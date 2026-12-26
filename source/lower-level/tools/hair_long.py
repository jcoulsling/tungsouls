# Long wet hair for the monster, grown lock by lock on the finished rest mesh.   python3 tools/hair_long.py  (after actors_build.mjs monster)
# 1 the bob is drawn in to the skull, 2 a solid distance field of head + hoodie is made, 3 every lock leaves an uneven parting / crown whorl, slides over
# the skull, falls, meets the shoulders and lies on them, 4 locks gather in wet clumps, 5 cards from hair_tex_monster.py are laid along them,
# 6 four two-link hair chains (Hr<FL|FR|BL|BR><0|1>, children of Head) carry everything below the ears; src/actors.js moves them.
import sys,json,numpy as np;sys.path.insert(0,'/home/claude/garage/tools')
from glbio import Glb
from PIL import Image
from scipy.ndimage import distance_transform_edt as EDT,gaussian_filter as G,map_coordinates as MC
R='/home/claude/garage/';F=R+'assets/mdl/act_monster.glb';T=R+'tools/actors_tmp/';rn=np.random.default_rng(9)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1));nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9);V=lambda *a:np.array(a,float)
g=Glb(F);pr=g.j['meshes'][0]['primitives'];A=pr[0]['attributes'];P=g.get(A['POSITION']).astype(float);N=g.get(A['NORMAL'])[:,:3].astype(float);UV=g.get(A['TEXCOORD_0'])
mat=lambda n:next(i for p in pr for i in[p['indices']] if g.j['materials'][p['material']]['name']==n);hi=g.get(mat('d_head')).reshape(-1,3).astype(int);bi=g.get(mat('d_body')).reshape(-1,3).astype(int)
# ---- 1 skull
im=.46*(1-np.asarray(Image.frombytes('L',(256,256),open(T+'mother_hair.raw','rb').read()).resize((512,512),Image.BILINEAR)).astype(float)/255);hu=np.unique(hi);uv=UV[hu]
lm=MC(G(im,2),[np.clip(uv[:,1],0,1)*511,np.clip(uv[:,0],0,1)*511],order=1);hs=((lm<.23)&(uv[:,1]<.60)).astype(float);key=np.round(P[hu],4);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();q=P[hu]
d2=((q[:,None]-q[None])**2).sum(-1);w=np.exp(-d2/.010**2);hs=(w@hs)/w.sum(1);hs=np.bincount(inv,hs)[inv]/np.bincount(inv)[inv]
c=V(0,1.862,.034);rad=V(.0815,.106,.101);e=(q-c)/rad;l=np.linalg.norm(e,axis=1);k=np.where(l>1,1+(l-1)*.22,l)/l;q2=c+e*k[:,None]*rad
low=ss(1.80,1.70,q[:,1])*(q[:,2]<.05);q2=q2*(1-low[:,None])+np.stack([np.clip(q[:,0],-.052,.052),q[:,1],np.maximum(q[:,2],-.045-.35*np.maximum(0,1.74-q[:,1]))],1)*low[:,None]
m=ss(.35,.75,hs)*(q[:,1]>1.68);P[hu]=q+(q2-q)*m[:,None];hair=np.zeros(len(P));hair[hu]=hs
def normals(idx):
    n=np.cross(P[idx[:,1]]-P[idx[:,0]],P[idx[:,2]]-P[idx[:,0]]);u,iv=np.unique(np.round(P,4),axis=0,return_inverse=True);iv=iv.ravel();a=np.zeros((len(u),3));[np.add.at(a,iv[idx[:,k]],n) for k in range(3)];return nz(a[iv])
hn=normals(hi);mv=hu[m>.02];N[mv]=nz(N[mv]*.3+hn[mv]*.7)
# ---- 2 solid field (polar silhouettes per slice, so folds and the inside of the hood do not matter)
st=.005;lo=V(-.32,1.05,-.30);dim=np.array([128,196,120]);tr=np.vstack([hi,bi]);tr=tr[(P[tr][:,:,1].max(1)>1.02)&(np.abs(P[tr][:,:,0]).max(1)<.30)]
ar=np.linalg.norm(np.cross(P[tr[:,1]]-P[tr[:,0]],P[tr[:,2]]-P[tr[:,0]]),axis=1);t=rn.choice(len(tr),500000,p=ar/ar.sum());r=rn.random((len(t),2));fl=r.sum(1)>1;r[fl]=1-r[fl];s=P[tr[t,0]]*(1-r.sum(1))[:,None]+P[tr[t,1]]*r[:,:1]+P[tr[t,2]]*r[:,1:]
cz=lambda y:.034*ss(1.66,1.80,y)-.012*(1-ss(1.66,1.80,y));NA=96;yi=((s[:,1]-lo[1])/st).astype(int);an=np.arctan2(s[:,0],s[:,2]-cz(s[:,1]));ai=((an/np.pi+1)*NA/2).astype(int)%NA;rm=np.zeros((dim[1],NA));ok=(yi>=0)&(yi<dim[1]);np.maximum.at(rm,(yi[ok],ai[ok]),np.hypot(s[:,0],s[:,2]-cz(s[:,1]))[ok])
for _ in range(3):rm=np.where(rm>0,rm,np.maximum(np.roll(rm,1,1),np.roll(rm,-1,1)))
gx,gy,gz=np.meshgrid(*[lo[i]+(np.arange(dim[i])+.5)*st for i in range(3)],indexing='ij');aa=((np.arctan2(gx,gz-cz(gy))/np.pi+1)*NA/2)%NA;so=np.hypot(gx,gz-cz(gy))<MC(rm,[((gy-lo[1])/st-.5),aa],order=1,mode='nearest')
do=EDT(~so)*st;cl=EDT(do<.060)*st>.060;cl&=(gy<1.78);so2=so|(cl&(np.hypot(gx*.9,gz)>.05)) # wet hair bridges the hollow between neck, hood and shoulder
D=G((EDT(~so2)-EDT(so2))*st,2.2);D0=G((EDT(~so)-EDT(so))*st,.8);bl=ss(1.70,1.80,gy);D=D*(1-bl)+D0*bl;DG=np.stack(np.gradient(G(D,1.6),st),0)
sd=lambda p:MC(D,((p-lo)/st-.5).T,order=1,mode='nearest')if p.ndim>1 else sd(p[None])[0]
gr=lambda p:nz(np.stack([MC(DG[i],((p-lo)/st-.5).T,order=1,mode='nearest') for i in range(3)],-1))if p.ndim>1 else gr(p[None])[0]
# ---- 3 growing
CY=json.load(open(T+'hair_wet.json'));cards={k:[c for c in CY if c['kind']==k] for k in('base','lock','string')}
part=lambda z:.013+.005*np.sin(z*95+1)+.003*np.sin(z*240);WH=V(.008,1.965,-.018) # parting in front of the whorl, a little to her left
def grow(p,ytip,off,flow0,front,stick=0.,ds=.011,lift=0.):
    p=p.copy();n=gr(p);p+=n*(off*.12-sd(p));d=nz(flow0-n*(flow0@n));L=[p.copy()];Ns=[n];s=0
    for i in range(90):
        fw=np.exp(-(s/.055)**2);want=flow0*fw+V(0,-1,0)*(1-.55*fw);y=p[1]
        if y<1.80 and stick==0:want=want+V(-p[0]*(3.2*ss(1.80,1.70,y)*ss(1.52,1.62,y)+2.5*ss(.12,.17,abs(p[0]))),0,(.42 if front else -.30)*ss(1.72,1.62,y)*ss(1.40,1.50,y))
        want=nz(want);dd=nz(d*.62+want*.38);q=p+dd*ds;o=off*(.12+.88*ss(0,.09,s))+lift*np.sin(min(1,s/.12)*np.pi);
        for _ in range(3):
            h=sd(q)
            if h<o:q=q+gr(q)*(o-h)*1.02
        if y>1.80 and stick and s>.02: # wet strings cling to the skin
            h=sd(q)
            if h>o:q=q-gr(q)*(h-o)*stick
        elif y>1.86 and sd(q)>o:q=q-gr(q)*(sd(q)-o)*.6
        dd=q-p;ln=np.linalg.norm(dd);d=nz(dd);p=p+d*min(ln,ds*1.15);s+=ds;L.append(p.copy());n=nz(Ns[-1]*.6+gr(p)*.4);Ns.append(nz(n-d*(n@d)))
        if p[1]<ytip:break
    return np.array(L),np.array(Ns)
tri=hi[(hair[hi].min(1)>.45)];cen=P[tr];ta=np.linalg.norm(np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]]),axis=1)
def roots(n,ok,sep):
    out=[]
    for _ in range(n*400):
        if len(out)>=n:break
        t=tri[rn.choice(len(tri),p=ta/ta.sum())];r=rn.random(2);r=1-r if r.sum()>1 else r;p=P[t[0]]*(1-r.sum())+P[t[1]]*r[0]+P[t[2]]*r[1]
        if ok(p) and all(np.linalg.norm(p-q)>sep for q in out):out.append(p)
    return out
def flow(p):
    x=p[0]-part(p[2]);s=1. if x>0 else -1.;b=ss(.03,-.03,p[2]-0);away=nz((p-WH)*V(1,0,1)+V(1e-4,0,0));lat=V(s*1.,-.15,.10 if p[2]>.03 else -.2);return nz(lat*(1-b)+away*b*V(1,1,1)+V(0,-.2,0)+rn.normal(0,.10,3))
S=[] # kind, path, normals, width
def add(kind,p,ytip,off,fl,front,width,**k):S.append(dict(kind=kind,path=(o:=grow(p,ytip,off,fl,front,**k))[0],n=o[1],w=width,front=front,stick=k.get('stick',0),yt=ytip))
isf=lambda p:p[2]+rn.normal(0,.022)*ss(.02,.06,abs(p[0]))>.022
face=lambda p:p[2]>.075 and p[1]<1.955
# under layer: from half way down the skull, to close the neck
for i,a in enumerate(np.linspace(0,1,20)):
    an=np.radians(-128+a*-104 if a<0 else 62+a*236);y=1.855+rn.normal(0,.008);p=c+V(np.sin(an)*.075,y-c[1],np.cos(an)*.095);fr=np.cos(an)>.05;add('base',p,(1.44 if fr else 1.30)+rn.normal(0,.03),.004,V(0,-1,0),fr,.056)
for p in roots(22,lambda p:p[1]>1.90 and not face(p),.024):add('base',p,(1.42 if isf(p) else 1.27)+rn.normal(0,.035),.007,flow(p),isf(p),.054)
# main locks from parting and whorl
for p in roots(64,lambda p:p[1]>1.905 and not face(p),.0125):f=isf(p);add('lock',p,(1.42 if f else 1.24)+rn.normal(0,.075),.0105+rn.random()*.006,flow(p),f,rn.uniform(.028,.042))
nm=len(S)
# the side that covers: heavy wet locks across her right brow and eye; on her left they fall outside the eye
for x,z,fx,fz,yt,w in((-.022,.112,-.62,.75,1.50,.030),(-.034,.105,-.72,.6,1.40,.034),(-.046,.098,-.75,.45,1.47,.036),(-.014,.098,-.80,.6,1.37,.030),(-.012,.114,-.50,.85,1.58,.022),(-.020,.112,-.46,.85,1.44,.022),(-.055,.082,-.8,.3,1.42,.038),(.026,.106,.95,.35,1.46,.032),(.036,.098,.95,.2,1.40,.036),(.052,.082,.9,.05,1.50,.036),(.062,.068,.8,0,1.41,.036)):
    p=c+nz(V(x/.08,.80,(z-.034)/.1))*rad*1.0;p=p+gr(p)*(.004-sd(p));add('lock',p,yt+rn.normal(0,.02),.007+rn.random()*.003,nz(V(fx,-.1,fz)),True,w,stick=.0)
for z in(.095,.078,.060,.042,.024,.006,-.010,-.026,-.042): # both sides of the parting start on it
    for sg in(-1,1):p=c+nz(V((part(z)-sg*.004)/.08,1,(z-.034)/.1))*rad;f=z>.02;add('lock',p+gr(p)*(.002-sd(p)),(1.45 if f else 1.27)+rn.normal(0,.06),.008+rn.random()*.004,nz(V(sg,-.05,.15 if f else -.35)),f,.040)
# single strings: some glued to the face, some over the clumps
for x,fx,yt,w in((.020,.16,1.70,.010),(.004,-.16,1.62,.013),(-.010,-.20,1.52,.016),(-.020,-.30,1.72,.013),(-.016,-.05,1.64,.010),(.034,.50,1.58,.013),(-.030,-.12,1.48,.017),(-.036,.10,1.70,.011),(-.024,-.24,1.56,.015),(-.028,-.34,1.66,.013)):
    p=c+nz(V(x/.08,.72,.70))*rad;p=p+gr(p)*(.003-sd(p));add('string',p,yt,.0022,nz(V(fx,-.3,.9)),True,w,stick=.8)
for p in roots(38,lambda p:p[1]>1.89 and not face(p),.016):f=isf(p);add('string',p,(1.36 if f else 1.20)+rn.normal(0,.08),.017+rn.random()*.007,flow(p),f,rn.uniform(.012,.017),lift=.003*rn.random())
# ---- 4 resample, gather
ROW={'base':12,'lock':14,'string':14};
def rs(L,n,k):s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];t=nz(np.gradient(L,axis=0));cu=np.r_[0,np.linalg.norm(np.diff(t,axis=0),axis=1)];a=np.cumsum(np.gradient(s)+np.convolve(cu,np.ones(3)/3,'same')*.16);a=(a-a[0])/(a[-1]-a[0]);u=np.interp(np.linspace(0,1,n+1),a,s);return np.stack([np.interp(u,s,L[:,i]) for i in range(3)],1),s[-1],u/s[-1]
def smooth(L,k):
    s=np.arange(-3*k,3*k+1);w=np.exp(-(s/k)**2/2);w/=w.sum();q=np.vstack([2*L[0]-L[3*k:0:-1],L,2*L[-1]-L[-2:-3*k-2:-1]]);return np.stack([np.convolve(q[:,i],w,'valid') for i in range(3)],1)
for o in S:
    if len(o['path'])>14:o['path']=smooth(o['path'],3 if o['kind']!='string' else 2);o['n']=nz(smooth(o['n'],2))
    n=ROW[o['kind']];o['p'],o['len'],o['v']=rs(o['path'],n,0);o['nn'],_=(lambda q:(np.stack([np.interp(o['v'],np.linspace(0,1,len(q)),q[:,i]) for i in range(3)],1),0))(o['n'])
lead=[i for i,o in enumerate(S) if o['kind']=='lock' and i%6==0 or (o['kind']=='lock' and i>=nm)]
for i,o in enumerate(S):
    if i in lead or o['kind']=='base':continue
    b,bd=None,.10
    for j in lead:
        if S[j]['front']!=o['front']:continue
        y=o['p'][-4,1];q=S[j]['p'][np.argmin(np.abs(S[j]['p'][:,1]-y))];dd=np.linalg.norm(q-o['p'][-4])
        if dd<bd:b,bd=j,dd
    if b is None or (o['kind']=='string' and rn.random()<.4):continue
    J=S[b]['p'];ys=J[::-1,1]
    for r in range(1,len(o['p'])):
        y=o['p'][r,1]
        if y>1.86:continue
        q=np.array([np.interp(y,ys,J[::-1,0]),y,np.interp(y,ys,J[::-1,2])]);o['p'][r]+=(q-o['p'][r])*.86*ss(1.84,1.44,y)
for o in S: # wet hair is never quite straight
    s=o['v']*o['len'];a,b,f=rn.normal(0,.0035),rn.uniform(0,6.3),rn.uniform(22,40);t=nz(np.gradient(o['p'],axis=0));sd_=nz(np.cross(t,o['nn']));o['p']+=sd_*(a*np.sin(s*f+b)*ss(.05,.25,s))[:,None];mn={'base':.004,'lock':.008,'string':.0025}[o['kind']]
    h=sd(o['p']);o['p']+=gr(o['p'])*np.clip(mn-h,0,.05)[:,None]
# ---- 5 cards
pos=[];occ=[];nor=[];uvs=[];idx=[];lk=[];cnt={};ctr=[];nv=0
for li,o in enumerate(S):
    K=cards[o['kind']];cd=K[int(rn.integers(len(K)))];fl=rn.random()<.5;c0,c1=(cd['u1'],cd['u0']) if fl else (cd['u0'],cd['u1']);nc={'base':3,'lock':2,'string':1}[o['kind']];p=o['p'];t=nz(np.gradient(p,axis=0));n=nz(o['nn']-t*(o['nn']*t).sum(1,keepdims=True));tw=rn.normal(0,.35)*ss(.35,1,o['v'])*(o['kind']!='base');b=nz(np.cross(n,t));n,b=n*np.cos(tw)[:,None]+b*np.sin(tw)[:,None],b*np.cos(tw)[:,None]-n*np.sin(tw)[:,None]
    v0=rn.uniform(0,.05);W=o['w']*(.40+.60*ss(0,.16,o['v']))*(1-.12*ss(.6,1,o['v']));row=[]
    for j in range(nc+1):
        s=j/nc*2-1;q=p+b*(s*W/2)[:,None]+n*((1-s*s)*W*.17*ss(.02,.16,o['v']))[:,None];mn={'base':.0025,'lock':.005,'string':.0018}[o['kind']];h=sd(q);q+=gr(q)*np.clip(mn-h,0,.05)[:,None];a=s*.62;nn=nz(n*np.cos(a)+b*np.sin(a)+gr(p)*.35);pos.append(q);nor.append(nn);uvs.append(np.stack([np.full(len(p),c0+(c1-c0)*j/nc),v0+(1-v0)*o['v']],1));lk+=[li]*len(p);occ.append(({'base':.60,'lock':.86,'string':1.}[o['kind']]+(.14*rn.random()-.02 if o['kind']=='lock' else 0))*(.70+.30*ss(.0,.16,o['v']))*(1-.30*ss(1.58,1.66,q[:,1])*ss(1.82,1.74,q[:,1])*ss(.10,.06,np.hypot(q[:,0],q[:,2])))*(1-.10*s*s)*(1-.22*ss(.35,1,o['v'])))
    R0=len(p)
    for j in range(nc):
        for r in range(R0-1):
            a=nv+j*R0+r;b_=a+R0;idx+=[a,a+1,b_,b_,a+1,b_+1]
    nv+=(nc+1)*R0;cnt[o['kind']]=cnt.get(o['kind'],0)+nc*(R0-1)*2
pos=np.vstack(pos);nor=np.vstack(nor);uvs=np.vstack(uvs);idx=np.array(idx).reshape(-1,3);lk=np.array(lk)
f=np.cross(pos[idx[:,1]]-pos[idx[:,0]],pos[idx[:,2]]-pos[idx[:,0]]);bad=(f*nor[idx[:,0]]).sum(1)<0;idx[bad]=idx[bad][:,[0,2,1]]
# ---- 6 chains
Y0,Y1,Y2=1.765,1.60,1.34;names=['FL','FR','BL','BR'];w4=[]
for o in S:
    p=o['p'];q=p[(p[:,1]<1.70)];q=q.mean(0) if len(q) else p[-1];x,z=q[0],q[2]+.012;r=np.hypot(x,z)+1e-6;L=ss(-.45,.45,x/r);f=ss(-.80,-.15,z/r);w4.append([f*L,f*(1-L),(1-f)*L,(1-f)*(1-L)])
w4=np.array(w4);piv=[];dm=np.array([o['w'] for o in S])
for k in range(4):
    row=[]
    for y in(Y0,Y1,Y2):
        a=[(o['p'][np.argmin(np.abs(o['p'][:,1]-y))],w4[i,k]**2*dm[i]) for i,o in enumerate(S) if np.abs(o['p'][:,1]-y).min()<.05 and w4[i,k]>.05];q=sum(p*w for p,w in a)/sum(w for _,w in a);q[1]=y;row.append(q)
    piv.append(row)
W0=g.world();nd=g.j['nodes'];hd=next(i for i,n in enumerate(nd) if n['name']=='Head');Hq=nd[hd];Hm=W0[hd];sk=g.j['skins'][0];jn=sk['joints'];IB=g.get(sk['inverseBindMatrices']);J0=len(jn)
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
hj=jn.index(hd);y=pos[:,1];sk_=np.array([o['stick']>0 for o in S])[lk];h=np.where(sk_,np.where(np.array([o['yt'] for o in S])[lk]>1.61,1.,ss(1.65,1.76,y)),ss(1.735,1.825,y)); # strings on the face stay with the face
l1=ss(1.705,1.485,y)*(1-h);l0=1-h-l1;ww=np.zeros((len(pos),9));ww[:,0]=h
for k in range(4):ww[:,1+2*k]=l0*w4[lk,k];ww[:,2+2*k]=l1*w4[lk,k]
o4=np.argsort(-ww,1)[:,:4];occ=None if 0 else np.concatenate(occ);wv=np.take_along_axis(ww,o4,1);wv/=wv.sum(1,keepdims=True);jm=np.array([hj]+[J0+i for i in range(8)]);ji=jm[o4];wq=np.round(wv*255).astype(int);wq[:,0]+=255-wq.sum(1);ji[wq==0]=0
A2=dict(COLOR_0=g.put(np.hstack([np.repeat(np.round(np.clip(occ,0,1)*255)[:,None],3,1),np.full((len(occ),1),255)]).astype(np.uint8),'VEC4',norm=True),POSITION=g.put(pos.astype(np.float32),'VEC3',mm=True),NORMAL=g.put(np.round(nor*127).astype(np.int8),'VEC3',norm=True),TEXCOORD_0=g.put(uvs.astype(np.float32),'VEC2'),JOINTS_0=g.put(ji.astype(np.uint8),'VEC4'),WEIGHTS_0=g.put(wq.astype(np.uint8),'VEC4',norm=True))
def tex(f,mime):
    g.j['images'].append(dict(bufferView=g.view(open(T+f,'rb').read()),mimeType='image/'+mime));i=len(g.j['images'])-1;g.j['textures'].append(dict(sampler=0,extensions={'EXT_texture_webp':{'source':i}}) if mime=='webp' else dict(sampler=0,source=i));return{'index':len(g.j['textures'])-1}
g.j['materials'].append(dict(name='d_long',doubleSided=True,alphaMode='MASK',alphaCutoff=.40,pbrMetallicRoughness=dict(baseColorTexture=tex('hair_wet_col.webp','webp'),metallicRoughnessTexture=tex('hair_wet_rgh.jpg','jpeg'),metallicFactor=0,roughnessFactor=1),normalTexture=tex('hair_wet_nor.jpg','jpeg')))
pr.append(dict(attributes=A2,indices=g.put(idx.ravel().astype(np.uint16),'SCALAR'),material=len(g.j['materials'])-1))
g.replace(A['POSITION'],P.astype(np.float32));a=g.j['accessors'][A['POSITION']];a['min']=P.min(0).tolist();a['max']=P.max(0).tolist();g.replace(A['NORMAL'],np.hstack([np.round(N*127).astype(np.int8),np.zeros((len(N),1),np.int8)]))
g.save(F);import os;print('hair locks',len(S),'tris',cnt,len(idx),'verts',len(pos),'KB',os.path.getsize(F)//1024);[print(names[k],np.round(piv[k],3).tolist()) for k in range(4)]
