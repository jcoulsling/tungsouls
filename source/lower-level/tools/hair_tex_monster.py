# Long black hair, drawn strand by strand and shaded with the real hair scan of Business_Female_03 (f016 opacity sheet).
#   python3 tools/hair_tex_monster.py   ->  tools/actors_tmp/hair_wet_{col.webp,nor.jpg,rgh.jpg} + hair_wet.json (card layout, in 0..1)
# Each card runs root (top) to tip (bottom). Hairs are gathered into wet strings that taper to points. Alpha is a soft ramp round
# a core at least 2.5 px wide, so mip levels keep their coverage under alphaTest.
import numpy as np, json
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as EDT, map_coordinates as MC
R='/home/claude/garage/';O=R+'tools/actors_tmp/';W=H=1024;SX=4
rn=np.random.default_rng(21);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def patch():
    s=np.asarray(Image.open(R+'raw/av/Business_Female_03__f016_opacity_color.tga').convert('RGB')).astype(np.float32)/255
    k=s.shape[0]/2048;p=(s*[.299,.587,.114]).sum(-1)[int(1190*k):int(1560*k),int(190*k):int(1700*k)];p=p/G(p,(60,24)).clip(.02);return np.clip(p,.2,2.6)
P=patch()
# name, width px, sub-strings, hairs, root fill, shortest end, tone
CARDS=[('base',150,5,150,1.0,.80,.62),('base',150,6,150,1.0,.74,.62),('lock',118,3,92,.98,.80,1.0),('lock',118,4,92,.96,.76,.92),('lock',118,2,84,.98,.84,1.08),('lock',118,3,88,.96,.70,.98),('string',56,2,22,.85,.70,1.0),('string',56,1,16,.8,.8,1.05),('string',56,1,12,.7,.75,.95)]
A=np.zeros((H,W*SX),np.float32);Z=np.full((H,W*SX),-9.,np.float32);C=np.zeros((H,W*SX),np.float32);v=np.arange(H)/(H-1);lay=[];x0=2
for n,(kind,w,ns,nh,fill,le,tone) in enumerate(CARDS):
    cw=(w-10)/2;cx=x0+w/2;walk=lambda a,k:np.interp(v,np.linspace(0,1,k),np.cumsum(rn.normal(0,a,k))-0)
    root=np.linspace(-1,1,ns+1);root=(root[1:]+root[:-1])/2+rn.normal(0,.10,ns);root=root-root.mean() if ns>1 else root*0
    order=np.argsort(root);pull=[]
    for k in range(ns):
        c=root[k]*(1-.42*ss(.25,1,v)*rn.random())+walk(.055,7)*ss(0,.4,v);pull.append(c)
    L=[1. if k==int(rn.integers(ns)) else rn.uniform(le,1) for k in range(ns)];L[int(rn.integers(ns))]=1.
    for i in range(nh):
        stray=rn.random()<(.07 if kind!='string' else .04);k=int(rn.integers(ns));h0=rn.uniform(-1,1)*fill;
        if rn.random()<.8:k=int(np.argmin(np.abs(np.array([p[0] for p in pull])-h0)))
        off=h0-pull[k][0];gather=1-(.80 if not stray else .35)*ss(.04,.62 if kind!='base' else .85,v)**.8;end=L[k]*(1-.22*rn.random()**2);taper=1-ss(.45,1,v/end)*(.86 if not stray else .3)
        x=pull[k]+off*gather*taper+walk(.012,12)*ss(0,.2,v);x=np.clip(x,-.97,.97)*cw+cx
        r=(rn.uniform(.95,1.7) if not stray else .9)*(1.35 if kind=='base' else 1)*(.55+.45*(1-ss(.8,1,v/end)))*np.where(v<end,1,0);r=np.where((r>0)&(r<.75),.75,r);beg=rn.uniform(0,.04)*(1+h0*h0)+.05*abs(h0)**2.5;r=np.where(v<beg,0,r*(.6+.4*ss(0,.05,v-beg)))
        z=rn.uniform(0,1)+(.9*(1-(off*2.2)**2)*ss(.1,.5,v))+(.6 if stray else 0);px=np.clip((h0*.5+.5)*.16+rn.random()*.84,0,1)*(P.shape[1]-1);sc=MC(P,[v*(P.shape[0]-1),np.full(H,px)+walk(3,6)],order=1,mode='nearest');lum=tone*rn.uniform(.52,1.42)*(.18+.82*sc)
        lo=int((x.min()-3)*SX);hi=int((x.max()+3)*SX)+1;xx=(np.arange(lo,hi)+.5)/SX;d=np.abs(xx[None]-x[:,None])/np.maximum(r,1e-3)[:,None];cov=(d<1)&(r[:,None]>0);zz=z[:,None]*2.2+np.sqrt(np.clip(1-d*d,0,1))*1.3
        b=cov&(zz>Z[:,lo:hi]);Z[:,lo:hi][b]=zz[b];A[:,lo:hi][cov]=1;C[:,lo:hi]=np.where(b,(lum[:,None]*(.72+.28*np.sqrt(np.clip(1-d*d,0,1)))),C[:,lo:hi])
    lay.append(dict(kind=kind,u0=(x0+4)/W,u1=(x0+w-4)/W));x0+=w+2
print('used',x0,'of',W)
ds=lambda a:a.reshape(H,W,SX).mean(-1);cov=ds(A);idx=EDT(A<.5,return_distances=False,return_indices=True);C=ds(C[tuple(idx)]);z=ds(np.maximum(Z[tuple(idx)],-1))
root=(.50+.50*ss(.0,.30,v))[:,None];deep=.62+.38*ss(.3,2.9,G(z,(3,1)));tone=C*root*deep
col=np.array([.115,.108,.115])*tone[...,None]*.90 # her black (mother: .115,.108,.115), wet
# alpha: soft shoulder outside the core -> mips stay covered
al=np.clip(np.maximum(cov,G(cov,(1.2,.9))*1.25),0,1)
hz=G(z,(3.,.6))*.62+G(z,(9,4.5))*3.4;nx=np.gradient(hz,axis=1)*.80;ny=np.gradient(hz,axis=0)*.6;N=np.dstack([-nx,-ny*-1,np.ones_like(nx)]);N/=np.linalg.norm(N,axis=-1,keepdims=True)
ridge=ss(1.4,3.6,G(z,(3,1.2)));rg=np.clip(.66-.27*ridge*ss(.05,.3,v)[:,None]-.05*(C.clip(0,2)-1),.34,.8)
sv=lambda a,f,s=None,**k:(lambda i:(i.resize(s,Image.LANCZOS) if s else i).save(O+f,**k))(Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)))
sv(np.dstack([col,al]),'hair_wet_col.webp',quality=78,alpha_quality=80,method=6);sv(N*.5+.5,'hair_wet_nor.jpg',quality=80);sv(np.dstack([np.clip(.5+.22*(C.clip(0,2)-.9),.15,.85),rg,rg*0]) if 1 else 0,'hair_wet_rgh.jpg',(512,512),quality=72);json.dump(lay,open(O+'hair_wet.json','w'))
print('mean core tone',(col.mean(-1)[al>.6]).mean(),'coverage by mip',[(np.asarray(Image.fromarray((al*255).astype(np.uint8)).resize((W>>m,H>>m),Image.BOX))>107).mean().round(3) for m in range(6)])
m=np.asarray(Image.open(O+'mother_hair_col.webp').convert('RGBA')).astype(float)/255;print('mother tone',m[...,:3].mean(-1)[m[...,3]>.6].mean())
bg=np.array([.45,.42,.40]);s=np.clip(np.dot(N,[-.3,.45,.84]),0,1)[...,None]**12*.35*(1-rg[...,None])+col*3;Image.fromarray((np.hstack([np.where(al[...,None]>.42,np.clip(s,0,1),bg),np.where(al[...,None]>.42,N*.5+.5,bg)])*255).astype(np.uint8)).save(R+'t.png')
