# The mother's hair: thick, black, shaggy, layered, a little longer than her shoulders. Grown lock by lock like the monster's (hair_long.py), but clean and dry.
#   python3 tools/hair_mum.py [in.glb] [out.glb]     default: assets/mdl/act_mother.glb in place. Safe to run again: an older m_hair and its bones are taken out first.
# Nothing about the head is typed in: eyes, crown, width, depth, shoulders, bag top are measured on the mesh it is given. Needs materials named m_head, m_body, m_bag, m_strap and bones LEye, REye, Head, L_Arm.
# Textures: tools/hair_tex_mum.py (run once). Motion: Hair() in src/actors.js through the bones Hr<FL|FR|BL|BR><0|1>.
import sys,json,os,numpy as np;sys.path.insert(0,'/home/claude/garage/tools')
from glbio import Glb
from scipy.ndimage import distance_transform_edt as EDT,gaussian_filter as G,map_coordinates as MC
R='/home/claude/garage/';F=sys.argv[1] if len(sys.argv)>1 else R+'assets/mdl/act_mother.glb';OUT=sys.argv[2] if len(sys.argv)>2 else F;T=R+'tools/actors_tmp/';rn=np.random.default_rng(int(os.environ.get('SEED',4)))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1));nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9);V=lambda *a:np.array(a,float)
g=Glb(F);pr=g.j['meshes'][0]['primitives'];mname=lambda p:g.j['materials'][p['material']]['name'];nd=g.j['nodes'];sk=g.j['skins'][0]
# ---- 0 take the old hair out, bones too (they are always the last ones)
pr[:]=[p for p in pr if mname(p)!='m_hair'];old={i for i,n in enumerate(nd) if n['name'].startswith('Hr')}
if old:
    IB=g.get(sk['inverseBindMatrices']);keep=[k for k,j in enumerate(sk['joints']) if j not in old];assert keep==list(range(len(keep)));sk['joints']=[sk['joints'][k] for k in keep];sk['inverseBindMatrices']=g.put(IB[keep],'MAT4');assert min(old)==len(nd)-len(old);del nd[min(old):]
    for n in nd:
        if 'children' in n:n['children']=[c for c in n['children'] if c not in old]
g.prune();pr=g.j['meshes'][0]['primitives']
A=pr[0]['attributes'];P=g.get(A['POSITION']).astype(float);assert all(p['attributes']['POSITION']==A['POSITION'] for p in pr);tri=lambda n:np.vstack([g.get(p['indices']).reshape(-1,3).astype(int) for p in pr if mname(p)==n]);W0=g.world();pos=lambda n:W0[next(i for i,x in enumerate(nd) if x['name']==n)][:3,3]
hi=tri('m_head');bi=np.vstack([tri(n) for n in('m_body','m_bag','m_strap')])
# ---- 1 measure her
E=(pos('LEye')+pos('REye'))/2;ey=E[1];H=P[np.unique(hi)];up=H[H[:,1]>ey+.02];top=up[:,1].max();rx=np.abs(up[:,0]).max();z0,z1=up[:,2].min(),up[:,2].max();c=V(0,ey+.018,(z0+z1)/2);rad=V(rx,top-c[1],(z1-z0)/2)
Bv=P[np.unique(bi)];sh=pos('L_Arm');q=Bv[(np.abs(np.abs(Bv[:,0])-.115)<.02)&(Bv[:,1]>sh[1]-.05)&(Bv[:,2]>sh[2]-.06)];SH=np.percentile(q[:,1],96);bag=P[np.unique(tri('m_bag'))];LONG=SH-.076;U=lambda h:ey+h
print('eyes %.3f crown %.3f half width %.3f depth %.3f shoulder line %.3f longest ends %.3f bag top %.3f'%(ey,top,rx,rad[2],SH,LONG,bag[:,1].max()))
# ---- 2 solid field
st=.005;lo=V(-.27,ey-.42,-.36);dim=np.array([108,int((top+.06-lo[1])/st),112]);tr=np.vstack([hi,bi]);tr=tr[(P[tr][:,:,1].max(1)>lo[1])&(np.abs(P[tr][:,:,0]).max(1)<.24)]
ar=np.linalg.norm(np.cross(P[tr[:,1]]-P[tr[:,0]],P[tr[:,2]]-P[tr[:,0]]),axis=1);t=rn.choice(len(tr),500000,p=ar/ar.sum());r=rn.random((len(t),2));fl=r.sum(1)>1;r[fl]=1-r[fl];s=P[tr[t,0]]*(1-r.sum(1))[:,None]+P[tr[t,1]]*r[:,:1]+P[tr[t,2]]*r[:,1:]
nk=pos('Neck');cz=lambda y:nk[2]+(c[2]-nk[2])*ss(U(-.13),U(-.02),y);NA=96;yi=((s[:,1]-lo[1])/st).astype(int);an=np.arctan2(s[:,0],s[:,2]-cz(s[:,1]));ai=((an/np.pi+1)*NA/2).astype(int)%NA;rm=np.zeros((dim[1],NA));ok=(yi>=0)&(yi<dim[1]);np.maximum.at(rm,(yi[ok],ai[ok]),np.hypot(s[:,0],s[:,2]-cz(s[:,1]))[ok])
for _ in range(3):rm=np.where(rm>0,rm,np.maximum(np.roll(rm,1,1),np.roll(rm,-1,1)))
gx,gy,gz=np.meshgrid(*[lo[i]+(np.arange(dim[i])+.5)*st for i in range(3)],indexing='ij');aa=((np.arctan2(gx,gz-cz(gy))/np.pi+1)*NA/2)%NA;so=np.hypot(gx,gz-cz(gy))<MC(rm,[((gy-lo[1])/st-.5),aa],order=1,mode='nearest')
do=EDT(~so)*st;cl=EDT(do<.035)*st>.035;cl&=(gy<U(-.07));so2=so|cl;D=G((EDT(~so2)-EDT(so2))*st,1.8);D0=G((EDT(~so)-EDT(so))*st,.8);bl=ss(U(-.13),U(-.05),gy);D=D*(1-bl)+D0*bl;DG=np.stack(np.gradient(G(D,1.6),st),0)
sd=lambda p:MC(D,((p-lo)/st-.5).T,order=1,mode='nearest')if p.ndim>1 else sd(p[None])[0]
gr=lambda p:nz(np.stack([MC(DG[i],((p-lo)/st-.5).T,order=1,mode='nearest') for i in range(3)],-1))if p.ndim>1 else gr(p[None])[0]
# ---- 3 growing
CY=json.load(open(T+'hair_dry.json'));cards={k:[q for q in CY if q['kind']==k] for k in('base','lock','fringe','fly')}
part=lambda z:-.012+.006*np.sin(z*80)+.004*np.sin(z*210);WH=V(-.010,top,c[2]-.38*rad[2])
def grow(p,ytip,off,flow0,front,lift=0.,flick=.8,ds=.009,reach=.06,fr=False,st0=.05):
    late=0;n=gr(p);p=p+n*(max(.0015,off*st0*(st0>.1))-sd(p));d=nz(flow0-n*(flow0@n)+n*lift*4);L=[p.copy()];Ns=[n];s=0
    a0=np.arctan2((p[0]-c[0])/rad[0],(p[2]-c[2])/rad[2])
    for i in range(80):
        fw=np.exp(-(s/reach)**2);y=p[1];want=flow0*fw+V(0,-1,0)*(1-.6*fw);rem=y-ytip
        if not fr:
            o_=gr(p);o_=nz(o_*V(1,.0,1)+V(1e-6,0,0));want=want+o_*flick*ss(.065,.015,rem)*2.1+V(0,.75,0)*abs(flick)*ss(.034,.0,rem)
            want=want+V(-p[0]*2.0*ss(U(-.05),U(-.10),y)*ss(U(-.20),U(-.13),y),0,(.22 if front else -.10)*ss(U(-.10),U(-.17),y))
        if not fr: # nothing but the fringe may cross the face
            az_=np.degrees(np.arctan2(p[0]/rad[0],(p[2]-c[2])/rad[2]));sg_=1. if (az_ if s>.02 else flow0[0])>0 else -1.;k_=ss(54,38,abs(az_))*ss(U(.125),U(.085),y);want=want+V(sg_*2.6,0,-.9)*k_
        want=nz(want);dd=nz(d*.66+want*.34);q=p+dd*ds;o=off*(st0+(1-st0)*ss(0,.085,s))+lift*np.sin(min(1,s/.19)*np.pi)**2
        for _ in range(3):
            h=sd(q)
            if h<o:q=q+gr(q)*(o-h)*1.02
        side=abs(p[0])/max(1e-6,np.hypot(p[0],p[2]-c[2]))
        if not fr:o=o*(1-.38*ss(.6,.95,side)*ss(U(.115),U(.06),y))
        h=sd(q)
        if y>U(-.03) and h>o:q=q-gr(q)*(h-o)*.45
        dd=q-p;ln=np.linalg.norm(dd);d=nz(dd);p=p+d*min(ln,ds*1.15);s+=ds;L.append(p.copy());n=nz(Ns[-1]*.6+gr(p)*.4);Ns.append(nz(n-d*(n@d)))
        late+=rem<.022
        if p[1]<ytip or s>.52 or late>4:break
    return np.array(L),np.array(Ns)
Hv=P[hi].mean(1);e=(Hv-c)/rad;az=np.degrees(np.arctan2(e[:,0],e[:,2]));aaz=np.abs(az);line=np.interp(aaz,[0,45,70,100,180],[.052,.050,.030,-.005,-.045]);T3=hi[(Hv[:,1]>U(0)+line)&(np.linalg.norm(e,axis=1)>.72)];ta=np.linalg.norm(np.cross(P[T3[:,1]]-P[T3[:,0]],P[T3[:,2]]-P[T3[:,0]]),axis=1)
def roots(n,ok,sep):
    o=[]
    for _ in range(n*500):
        if len(o)>=n:break
        t=T3[rn.choice(len(T3),p=ta/ta.sum())];r=rn.random(2);r=1-r if r.sum()>1 else r;p=P[t[0]]*(1-r.sum())+P[t[1]]*r[0]+P[t[2]]*r[1]
        if ok(p) and all(np.linalg.norm(p-q)>sep for q in o):o.append(p)
    return o
hgt=lambda p:(p[1]-c[1])/rad[1];azi=lambda p:np.degrees(np.arctan2((p[0]-c[0])/rad[0],(p[2]-c[2])/rad[2]))
def flow(p,j=.13):
    x=p[0]-part(p[2]);s=1. if x>0 else -1.;b=ss(.35,-.1,(p[2]-c[2])/rad[2]);away=nz((p-WH)*V(1,0,1)+V(1e-4,0,0));away=nz(V(away[0]+s*.7*max(0,away[2]),0,min(away[2],.12)));lat=V(s,-.12,.12);return nz(lat*(1-b)+away*b+V(0,-.15,0)+rn.normal(0,j,3))
S=[]
def add(kind,p,ytip,off,fl,front,width,ao,**k):o=grow(p,ytip,off,fl,front,**k);S.append(dict(kind=kind,path=o[0],n=o[1],w=width,front=front,ao=ao,wave=k.get('fr',False)))
isf=lambda p:abs(azi(p)+rn.normal(0,14))<88
free=lambda p:abs(azi(p))>42 or hgt(p)>.93          # the fringe has its own roots
# under layers: dark, dense, no light through
for a in np.linspace(58,302,22):
    an=np.radians(a);p=c+V(np.sin(an)*rad[0],.10*rad[1]+rn.normal(0,.004),np.cos(an)*rad[2])*1.0;fr=np.cos(an)>.1;add('base',p,LONG+.02+rn.normal(0,.012)+(.012 if fr else 0),.005,V(0,-1,0),fr,.050,.52,flick=.2)
for p in roots(24,lambda p:hgt(p)>.55 and free(p),.022):add('base',p,LONG+.045+rn.normal(0,.02),.009,flow(p),isf(p),.052,.60,flick=.4,lift=.003)
# long layer
for p in roots(40,lambda p:hgt(p)<.72 and abs(azi(p))>50,.014):f=isf(p);add('lock',p,LONG+rn.normal(.006,.014)+(.010 if f else 0),.009+rn.random()*.004,flow(p),f,rn.uniform(.026,.036),.80,flick=rn.choice([.9,.7,-.3],p=[.5,.3,.2]),lift=.004)
# middle layer: steps from collar to jaw
for p in roots(46,lambda p:.45<hgt(p)<.93 and abs(azi(p))>40,.015):f=isf(p);add('lock',p,rn.uniform(SH-.03,U(-.095)),.0135+rn.random()*.005,flow(p),f,rn.uniform(.024,.036),.92,flick=rn.uniform(.5,1.2),lift=.007)
# top layer from parting and whorl, ends between cheek and shoulder
for p in roots(34,lambda p:hgt(p)>.86 and free(p),.013):f=isf(p);add('lock',p,rn.uniform(U(-.165),U(-.045)),.021+rn.random()*.006,flow(p),f,rn.uniform(.026,.038),1.,flick=rn.uniform(.5,1.2),lift=.008)
for zz in np.linspace(.62,-.62,10): # both sides of the parting start on it, and the whorl is closed crosswise
    for sg in(-1,1):
        z=c[2]+zz*rad[2];p=c+V((part(z)-sg*.017)/rad[0],np.sqrt(max(.05,1-zz*zz)),zz)*rad;f=zz>.05;add('lock',p,rn.uniform(U(-.17),U(-.06)),.020+rn.random()*.004,nz(V(sg,-.05,.10-.55*ss(.1,-.6,zz))+rn.normal(0,.08,3)),f,.038,1.,flick=rn.uniform(.4,1.),lift=.003,st0=.62)
for a in np.linspace(100,260,9):an=np.radians(a+rn.normal(0,6));p=WH+V(np.sin(an)*-.024,0,np.cos(an)*-.020);add('lock',p,rn.uniform(U(-.17),U(-.03)),.022,nz(V(np.sin(an),-.05,np.cos(an))),False,.040,1.,flick=.7,lift=.003,st0=.62)
# pieces that frame the face
for sg in(-1,1):
    for k in range(7):an=np.radians(sg*(50+k*4.5));p=c+nz(V(np.sin(an),.75+.35*rn.random(),np.cos(an)))*rad;add('lock' if k%2 else 'fringe',p,rn.uniform(U(-.17),U(-.07)) if k<4 else LONG+.02+rn.random()*.02,.010+.0015*k,nz(V(sg*1.,-.2,.22)),True,rn.uniform(.020,.028),.94,flick=rn.uniform(.3,1.),lift=.007,reach=.075)
# fringe: rooted well back, broken into points that stop at the brow bar; opens a little left of the middle
for pas in range(2):
    n=(13,16)[pas]
    for k in range(n):
        a=-50+100*(k+.5+rn.uniform(-.3,.3))/n;an=np.radians(a);p=c+nz(V(np.sin(an)*.8,(.98,2.1)[pas],np.cos(an)*.9))*rad;gap=np.exp(-((a+9)/6.5)**2);y=U(rn.choice([.010,.022,.034,.047],p=[.16,.32,.30,.22])+.006*rn.random()+.003+.012*gap-.010*ss(33,46,abs(a)));sw=(1. if a>-9 else -1.);add('fringe',p,y,(.005,.0125)[pas]+rn.random()*.005,nz(V(np.sin(an)*.55+sw*.10,-.15,.9)),True,rn.uniform(.019,.027)*(1.25 if pas==0 else 1),(.66,.98)[pas],fr=True,lift=(.003,.006)[pas],reach=(.05,.075)[pas],st0=(.05,.5)[pas])
# from the fringe over the temples: longer step by step, down to the cheekbone and jaw
for sg in(-1,1):
    for k in range(9):an=np.radians(sg*(40+k*3.6));p=c+nz(V(np.sin(an)*.9,1.15-.05*k+.1*rn.random(),np.cos(an)))*rad;add('fringe',p,U(.004-.012*k-.012*rn.random()),.008+.0012*k,nz(V(sg*.75,-.2,.55)),True,rn.uniform(.020,.028),.92,flick=rn.uniform(.0,.7),lift=.006,reach=.06)
# flyaways
for p in roots(46,lambda p:hgt(p)>.35 and free(p),.014):f=isf(p);add('fly',p,rn.uniform(LONG+.01,U(-.03)),.018+rn.random()*.010,flow(p,.35),f,rn.uniform(.012,.020),1.,flick=rn.uniform(.2,.9),lift=.010)
# ---- 4 resample, loose waves, light gathering
ROW={'base':8,'lock':9,'fringe':8,'fly':9}
def rs(L,n,k):s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];t=nz(np.gradient(L,axis=0));cu=np.r_[0,np.linalg.norm(np.diff(t,axis=0),axis=1)];a=np.cumsum(np.gradient(s)+np.convolve(cu,np.ones(3)/3,'same')*.16);a=(a-a[0])/(a[-1]-a[0]);u=np.interp(np.linspace(0,1,n+1),a,s);return np.stack([np.interp(u,s,L[:,i]) for i in range(3)],1),s[-1],u/s[-1]
def smooth(L,k):
    s=np.arange(-3*k,3*k+1);w=np.exp(-(s/k)**2/2);w/=w.sum();q=np.vstack([2*L[0]-L[3*k:0:-1],L,2*L[-1]-L[-2:-3*k-2:-1]]);return np.stack([np.convolve(q[:,i],w,'valid') for i in range(3)],1)
smooth=lambda L,k:np.stack([np.convolve(np.r_[2*L[0,i]-L[3*k:0:-1,i],L[:,i],2*L[-1,i]-L[-2:-3*k-2:-1,i]],(w:=np.exp(-(np.arange(-3*k,3*k+1)/k)**2/2))/w.sum(),'valid') for i in range(3)],1)
for o in S:
    if len(o['path'])>8:o['path']=smooth(o['path'],2);o['n']=nz(smooth(o['n'],2))
    n=ROW[o['kind']];L,N_=o['path'],o['n'];o['p'],o['len'],o['v']=rs(L,n,0);o['nn']=np.stack([np.interp(o['v'],np.linspace(0,1,len(N_)),N_[:,i]) for i in range(3)],1)
lead=[i for i,o in enumerate(S) if o['kind']=='lock' and i%4==0]
for i,o in enumerate(S):
    if i in lead or o['kind'] not in('lock','fly') or o['p'][-1,1]>U(-.02):continue
    b,bd=None,.05
    for j in lead:
        if S[j]['front']!=o['front']:continue
        y=o['p'][-3,1];q=S[j]['p'][np.argmin(np.abs(S[j]['p'][:,1]-y))];dd=np.linalg.norm(q-o['p'][-3])
        if dd<bd:b,bd=j,dd
    if b is None:continue
    J=S[b]['p'];k=np.argsort(J[:,1])
    for r in range(1,len(o['p'])):y=o['p'][r,1];q=np.array([np.interp(y,J[k,1],J[k,0]),y,np.interp(y,J[k,1],J[k,2])]);o['p'][r]+=(q-o['p'][r])*.36*ss(U(.0),U(-.16),y)
for o in S:
    s=o['v']*o['len'];t=nz(np.gradient(o['p'],axis=0));b=nz(np.cross(t,o['nn']));am={'base':.003,'lock':.0058,'fringe':.0022,'fly':.007}[o['kind']];wl=rn.uniform(.12,.20)*(.6 if o['kind']=='fringe' else 1);f0=rn.uniform(0,6.3);env=ss(.03,.16,s) if o['kind']!='fringe' else ss(.02,.08,s);o['p']+=b*(am*rn.uniform(.5,1.3)*np.sin(s/wl*6.283+f0)*env)[:,None]+o['nn']*(am*.7*np.sin(s/wl*6.283+f0+1.6)*env)[:,None]
    mn={'base':.0035,'lock':.007,'fringe':.004,'fly':.010}[o['kind']]*ss(0,.03,s)+.001;o['p']+=gr(o['p'])*np.clip(mn-sd(o['p']),0,.05)[:,None]
# ---- 5 cards
ps=[];occ=[];nor=[];uvs=[];idx=[];lk=[];cnt={};nv=0
for li,o in enumerate(S):
    K=cards[o['kind']];cd=K[int(rn.integers(len(K)))];c0,c1=(cd['u1'],cd['u0']) if rn.random()<.5 else (cd['u0'],cd['u1']);nc={'base':3,'lock':2,'fringe':2,'fly':1}[o['kind']];p=o['p'];v=o['v'];t=nz(np.gradient(p,axis=0));n=nz(o['nn']-t*(o['nn']*t).sum(1,keepdims=True));tw=rn.normal(0,.30)*ss(.3,1,v)*(o['kind']!='base');b=nz(np.cross(n,t));n,b=n*np.cos(tw)[:,None]+b*np.sin(tw)[:,None],b*np.cos(tw)[:,None]-n*np.sin(tw)[:,None]
    v0=rn.uniform(0,.03);W=o['w']*(.42+.58*ss(0,.20,v))*(1-.18*ss(.6,1,v));R0=len(p)
    for j in range(nc+1):
        s=j/nc*2-1;q=p+b*(s*W/2)[:,None]+n*((1-s*s)*W*.15*ss(.02,.18,v))[:,None];mn={'base':.0025,'lock':.0045,'fringe':.0025,'fly':.004}[o['kind']];q+=gr(q)*np.clip(mn*ss(0,.1,v)+.0008-sd(q),0,.05)[:,None];a=s*.50
        nn=nz(n*np.cos(a)+b*np.sin(a)+gr(p)*.6);ps.append(q);nor.append(nn);uvs.append(np.stack([np.full(R0,c0+(c1-c0)*j/nc),v0+(1-v0)*v],1));lk+=[li]*R0
        hol=.30*ss(U(-.19),U(-.12),q[:,1])*ss(U(-.02),U(-.09),q[:,1])*ss(.10,.06,np.hypot(q[:,0],q[:,2]-nk[2]));occ.append(o['ao']*(.74+.26*ss(0,.18,v))*(1-hol)*(1-.08*s*s)*(1-.10*ss(.5,1,v)))
    for j in range(nc):
        for r in range(R0-1):a=nv+j*R0+r;b_=a+R0;idx+=[a,a+1,b_,b_,a+1,b_+1]
    nv+=(nc+1)*R0;cnt[o['kind']]=cnt.get(o['kind'],0)+nc*(R0-1)*2
Q=np.vstack(ps);nor=np.vstack(nor);uvs=np.vstack(uvs);occ=np.concatenate(occ);idx=np.array(idx).reshape(-1,3);lk=np.array(lk);f=np.cross(Q[idx[:,1]]-Q[idx[:,0]],Q[idx[:,2]]-Q[idx[:,0]]);bad=(f*nor[idx[:,0]]).sum(1)<0;idx[bad]=idx[bad][:,[0,2,1]]
# ---- 6 chains: jaw, collar, ends
Y0,Y1,Y2=U(-.070),(U(-.070)+LONG)/2,LONG;names=['FL','FR','BL','BR'];w4=[]
for o in S:
    p=o['p'];q=p[p[:,1]<U(-.10)];q=q.mean(0) if len(q) else p[-1];x,z=q[0],q[2]-nk[2]-.01;r=np.hypot(x,z)+1e-6;L=ss(-.45,.45,x/r);f=ss(-.70,.05,z/r);w4.append([f*L,f*(1-L),(1-f)*L,(1-f)*(1-L)])
w4=np.array(w4);piv=[]
for k in range(4):
    row=[]
    for y in(Y0,Y1,Y2):a=[(o['p'][np.argmin(np.abs(o['p'][:,1]-y))],w4[i,k]**2*o['w']) for i,o in enumerate(S) if o['kind']!='fly' and np.abs(o['p'][:,1]-y).min()<.02 and w4[i,k]>.05];q=sum(p*w for p,w in a)/sum(w for _,w in a);q[1]=y;row.append(q)
    piv.append(row)
hd=next(i for i,n in enumerate(nd) if n['name']=='Head');Hq=nd[hd];Hm=W0[hd];jn=sk['joints'];IB=g.get(sk['inverseBindMatrices']);J0=len(jn)
def mq(m):
    w=np.sqrt(max(0,1+m[0,0]+m[1,1]+m[2,2]))/2;x=np.sqrt(max(0,1+m[0,0]-m[1,1]-m[2,2]))/2;y=np.sqrt(max(0,1-m[0,0]+m[1,1]-m[2,2]))/2;z=np.sqrt(max(0,1-m[0,0]-m[1,1]+m[2,2]))/2
    i=int(np.argmax([w,x,y,z]))
    if i==0:x,y,z=(m[2,1]-m[1,2])/4/w,(m[0,2]-m[2,0])/4/w,(m[1,0]-m[0,1])/4/w
    elif i==1:w,y,z=(m[2,1]-m[1,2])/4/x,(m[0,1]+m[1,0])/4/x,(m[0,2]+m[2,0])/4/x
    elif i==2:w,x,z=(m[0,2]-m[2,0])/4/y,(m[0,1]+m[1,0])/4/y,(m[1,2]+m[2,1])/4/y
    else:w,x,y=(m[1,0]-m[0,1])/4/z,(m[0,2]+m[2,0])/4/z,(m[1,2]+m[2,1])/4/z
    return[float(v) for v in(x,y,z,w)]
for k,n in enumerate(names):
    i=len(nd);loc=np.linalg.inv(Hm)@np.r_[piv[k][0],1];nd.append(dict(name=f'Hr{n}0',translation=loc[:3].tolist(),rotation=mq(np.linalg.inv(Hm)[:3,:3]),children=[i+1]));nd.append(dict(name=f'Hr{n}1',translation=(piv[k][1]-piv[k][0]).tolist(),extras={'tip':(piv[k][2]-piv[k][1]).tolist()}));Hq.setdefault('children',[]).append(i);jn+=[i,i+1]
    for q in piv[k][:2]:m=np.eye(4);m[:3,3]=-q;IB=np.vstack([IB,m.T.reshape(1,16).astype(np.float32)])
sk['inverseBindMatrices']=g.put(IB.astype(np.float32),'MAT4')
hj=jn.index(hd);y=Q[:,1];h=ss(U(-.105),U(-.035),y);fr_=np.array([o['kind']=='fringe' and o['wave'] for o in S])[lk];h=np.where(fr_,1.,h);l1=ss(Y1+.045,Y1-.035,y)*(1-h);l0=1-h-l1;ww=np.zeros((len(Q),9));ww[:,0]=h
for k in range(4):ww[:,1+2*k]=l0*w4[lk,k];ww[:,2+2*k]=l1*w4[lk,k]
o4=np.argsort(-ww,1)[:,:4];wv=np.take_along_axis(ww,o4,1);wv/=wv.sum(1,keepdims=True);jm=np.array([hj]+[J0+i for i in range(8)]);ji=jm[o4];wq=np.round(wv*255).astype(int);wq[:,0]+=255-wq.sum(1);ji[wq==0]=0
A2=dict(COLOR_0=g.put(np.hstack([np.repeat(np.round(np.clip(occ,0,1)*255)[:,None],3,1),np.full((len(occ),1),255)]).astype(np.uint8),'VEC4',norm=True),POSITION=g.put(Q.astype(np.float32),'VEC3',mm=True),NORMAL=g.put(np.round(nor*127).astype(np.int8),'VEC3',norm=True),TEXCOORD_0=g.put(np.round(np.clip(uvs,0,1)*65535).astype(np.uint16),'VEC2',norm=True),JOINTS_0=g.put(ji.astype(np.uint8),'VEC4'),WEIGHTS_0=g.put(wq.astype(np.uint8),'VEC4',norm=True))
def tex(f,mime):
    g.j['images'].append(dict(bufferView=g.view(open(T+f,'rb').read()),mimeType='image/'+mime));i=len(g.j['images'])-1;g.j['textures'].append(dict(sampler=0,extensions={'EXT_texture_webp':{'source':i}}) if mime=='webp' else dict(sampler=0,source=i));return{'index':len(g.j['textures'])-1}
g.j['materials'].append(dict(name='m_hair',doubleSided=True,alphaMode='MASK',alphaCutoff=.40,pbrMetallicRoughness=dict(baseColorTexture=tex('hair_dry_col.webp','webp'),metallicRoughnessTexture=tex('hair_dry_rgh.jpg','jpeg'),metallicFactor=0,roughnessFactor=1),normalTexture=tex('hair_dry_nor.jpg','jpeg')))
pr.append(dict(attributes=A2,indices=g.put(idx.ravel().astype(np.uint16),'SCALAR'),material=len(g.j['materials'])-1));g.save(OUT);print('locks',len(S),'tris',cnt,len(idx),'verts',len(Q),'KB',os.path.getsize(OUT)//1024)
