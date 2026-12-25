# Bakes the avatar textures: 1024 colour / normal / roughness(G)+AO from Rocketbox TGAs.
# Monster: his own maps blended with rust, grime and concrete scans (Poly Haven, CC0, assets/tx).
import numpy as np, os, sys
from PIL import Image, ImageFilter
R='/home/claude/garage/'; A=R+'raw/av/'; T=R+'raw/tx/'; O=R+'tools/actors_tmp/'
def L(f,s=None,m='RGB'):
    i=Image.open(f).convert(m)
    if s: i=i.resize((s,s),Image.LANCZOS)
    return np.asarray(i).astype(np.float32)/255
def S(a,f,q=82):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    im.save(O+f,quality=q,**({'subsampling':0} if 'nor' in f else {}))
def lum(c): return (c*[.299,.587,.114]).sum(-1,keepdims=True)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def norm(n): v=n*2-1; return v/np.maximum(1e-4,np.linalg.norm(v,axis=-1,keepdims=True))
def nout(v): v=v/np.linalg.norm(v,axis=-1,keepdims=True); return v*.5+.5
def rough(sp,base,k): return np.clip(base-k*sp,.28,.98)
def rgb(r):
    r=r[...,0] if r.ndim==3 else r
    return np.stack([np.ones_like(r),r,np.zeros_like(r)],-1)
def flipg(n): n=n.copy(); return n   # Rocketbox normals: checked visually, +Y up
def tile(f,s,n,rot=False):
    a=L(T+f,s//n); a=np.tile(a,(n,n,1)); return np.rot90(a).copy() if rot else a
which=sys.argv[1:] or ['mother','girl','boy','monster']
if 'mother' in which:
    f=A+'Female_Adult_14__f017_'
    for p in ['body','head']:
        c=L(f+p+'_color.tga',1024); sp=L(f+p+'_specular.tga',1024)
        if p=='body': c=c*np.array([.93,.93,.95])
        S(c,f'mother_{p}_col.jpg')
        if p=='body':   # first person: full 2048 scan for hands and knit
            c2=L(f+p+'_color.tga',2048)*np.array([.93,.93,.95]);n2=L(f+p+'_normal.tga',2048);y,x=np.mgrid[0:2048,0:2048]/2048;m=((y>.555)&((x<.305)|(x>.695)))[...,None]*.5;v=norm(n2);v[...,:2]*=1-m;n2=nout(v)
            for a,k,q in((c2,'col',80),(n2,'nor',82)):Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(O+f'mother_body_{k}.webp',quality=q,method=6)
        n=L(f+p+'_normal.tga',1024)
        if p=='body':   # denim creases at half strength (lighting: white streaks under a rim)
            y,x=np.mgrid[0:1024,0:1024]/1024; m=((y>.555)&((x<.305)|(x>.695)))[...,None]*.5; v=norm(n); v[...,:2]*=1-m; n=nout(v)
        S(n,f'mother_{p}_nor.jpg',84); S(rgb(rough(sp,.95 if p=='body' else .74,2.1 if p=='body' else 1.1)),f'mother_{p}_rgh.jpg',70)
    o=L(f+'opacity_color.tga',1024,'RGBA'); a=o[...,3:]
    Image.fromarray((o*255).astype(np.uint8),'RGBA').save(O+'mother_hair_col.webp',quality=86,alpha_quality=90)
def kid(name,f,shirt):
    for p in ['body','head']:
        c=L(f+p+'_color.tga',1024); sp=L(f+p+'_specular.tga',1024)
        if p=='body': c=shirt(c)
        s=1024 if p=='head' else 512
        rs=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((s,s),Image.LANCZOS)).astype(np.float32)/255
        S(rs(c),f'{name}_{p}_col.jpg'); S(rs(L(f+p+'_normal.tga',1024)),f'{name}_{p}_nor.jpg',82); S(rs(rgb(rough(sp,.93 if p=='body' else .7,1.8 if p=='body' else 1.0))),f'{name}_{p}_rgh.jpg',65)
def girl(c):   # magenta tee -> worn mustard-rose, keeps its folds; logo removed by using channel ratio
    r,g,b=c[...,0],c[...,1],c[...,2]; m=(ss(.18,.42,np.minimum(r,b)-g))[...,None]; m=blur(m[...,0],1)[...,None]
    l=np.clip(lum(c)/.36,0,1.7); t=np.array([.70,.30,.16])*(.18+.82*l)
    c=c*(1-m)+t*m; w=ss(.75,.95,c.min(-1))[...,None]; return c*(1-w*.16)
def boy(c):    # saturated blue jumper -> muted brick/ochre warm knit
    r,g,b=c[...,0],c[...,1],c[...,2]; m=blur(ss(.10,.30,b-r),1.2)[...,None]
    l=np.clip(lum(c)/.33,0,2.0); t=np.array([.62,.40,.14])*(.15+.85*np.minimum(l,1.5)); return c*(1-m)+t*m
if 'girl' in which: kid('girl',A+'Female_Child_01__cf001_',girl)
if 'boy' in which: kid('boy',A+'Male_Child_01__cm001_',boy)
if 'monster' in which:
    N=1024; f=A+'Medical_Male_05__m163_'
    rust=tile('rust_coarse_01_diff.jpg',N,2); rm=tile('rusty_metal_04_diff.jpg',N,2,True); crack=tile('cracked_concrete_diff.jpg',N,2); cl=tile('concrete_layers_02_diff.jpg',N,1)
    nr=norm(tile('rust_coarse_01_nor_gl.jpg',N,2)); nc=norm(tile('cracked_concrete_nor_gl.jpg',N,2)); nw=norm(tile('concrete_wall_006_nor_gl.jpg',N,2))
    yy,xx=np.mgrid[0:N,0:N]/N
    def mk(p):
        c=L(f+p+'_color.tga',N); n=norm(L(f+p+'_normal.tga',N)); sp=L(f+p+'_specular.tga',N); r,g,b=c[...,0],c[...,1],c[...,2]; l=lum(c)
        lr=lum(rust); lc=lum(crack); ll=lum(cl); stain=ss(.30,.62,(ll-ll.mean())*1.6+.5); blot=blur(lr[...,0],7)[...,None]; blot=ss(blot.mean()-.03,blot.mean()+.09,blot)
        if p=='body':
            blue=blur(ss(.12,.34,b-r)*ss(-.02,.12,b-g),1.2)[...,None]; green=blur(ss(.07,.2,g-r)*ss(-.02,.05,g-b),1.2)[...,None]*(1-blue)
            skin=blur(ss(.05,.16,r-b),1.5)[...,None]*(1-blue)*(1-green); dark=ss(.14,.05,l)*(1-skin); shoe=ss(.62,.8,c.min(-1))[...,None]
            # apron: cracked vulcanised rubber gone brown-black, rust bleeding through
            la=np.clip(l/.40,.15,1.7); ap=np.array([.235,.205,.165])*la; ap=ap*(.45+1.1*lc/lc.mean()*.55); ap=ap*(1-blot*.72)+rust*np.array([.62,.46,.38])*.85*la*blot*.72
            ap=ap*(1-.38*ss(.78,.95,yy)[...,None])*np.array([1.42,1.40,1.38])   # soaked darker toward the hem
            gr=np.array([.215,.225,.185])*np.clip(l/.33,.1,1.8); gr=gr*(.55+.45*ll/ll.mean()); gr=gr*.78*(1-.4*ss(.35,.75,1-ll/ll.max()));gr=gr*(1-stain*.6)+np.array([.10,.062,.04])*stain*.6
            sk=l*np.array([.80,.76,.69])*(.35+.65*lc/lc.mean()); vein=ss(.0,.22,lc.mean()-lc); sk=sk*(1-vein*.6*np.array([.55,.8,.85])); sk=sk*(1-stain*.42*np.array([.6,.85,1.]))
            wet=ss(.45,.75,blur(lum(rm)[...,0],9)[...,None]/lum(rm).max()*1.5); sk=sk*1.30*(1-.40*blot)*(1-.15*wet)
            tip=ss(.80,1.,yy)[...,None]; sk=sk*(1-.55*tip*np.array([.8,.95,1.]))    # fingers and wrists darken
            o=c*.12+0; o=o*(1-blue)+ap*blue; o=o*(1-green)+gr*green; o=o*(1-skin)+sk*skin; o=o*(1-shoe)+(np.array([.12,.105,.09])*(.5+rust))*shoe
            rg=.86*(1-blue)+(.50+.36*blot+.1*lc)*blue; rg=rg*(1-skin)+(.80-.42*np.maximum(wet,blot*.8))*skin
            nn=n.copy(); k=blue*1.0+skin*1.15+green*.35; nn[...,:2]=n[...,:2]*1.15+nc[...,:2]*k*.75+nr[...,:2]*blue*blot*.5
            # torn hem of the apron: alpha
            al=np.ones((N,N),np.float32)
            return o,nout(nn),rg,al
        if p=='head':
            hair=ss(.30,.14,l)*(1-ss(.52,.6,yy)[...,None]); eye=((xx-.262)**2+(yy-.93)**2<.075**2)[...,None]
            sk=.95*l*np.array([.80,.76,.70])*(.4+.6*lc/lc.mean())*(1-stain*.35); 
            sock=np.zeros((N,N,1),np.float32)
            for cx,cy in[(.432,.283),(.568,.283)]: sock=np.maximum(sock,np.exp(-(((xx-cx)/.062)**2+((yy-cy)/.046)**2)**1.2)[...,None])
            sk=sk*(1-.97*np.clip(sock*1.15,0,1)); o=sk*(1-hair)+c*.35*hair; o=np.where(eye,np.array([.006,.005,.005]),o)
            nn=n.copy(); nn[...,:2]=n[...,:2]*1.35+nc[...,:2]*(1-hair)*.8; rg=(.52+.3*lc)*(1-hair)+.7*hair; rg=np.where(eye,.12,rg); return o,nout(nn),rg,None
        la=np.clip(l/.62,.1,1.5); rg_=lum(rust)*np.array([1.06,1.0,.92]); o=np.array([.40,.38,.345])*la*(.55+.45*ll/ll.mean()); o=o*(1-blot*.55)+rg_*np.array([.42,.38,.34])*blot*.55
        # the mask: soaked dark where the mouth would be
        d=np.exp(-(((xx-.815)/.085)**2+((yy-.79)/.075)**2)**1.3)[...,None]; o=o*(1-.9*d*np.array([.90,.95,1.]))
        nn=n.copy(); nn[...,:2]=n[...,:2]*1.4+nw[...,:2]*.35; return o,nout(nn),.86-.40*np.maximum(d,blot*.85),None
    for p in['body','head','protection']:
        o,n,rg,al=mk(p); q=p if p!='protection' else 'mask'
        S(o,f'monster_{q}_col.jpg',84); S(n,f'monster_{q}_nor.jpg',80 if p!='protection' else 78); S(rgb(np.broadcast_to(rg,(N,N,1))),f'monster_{q}_rgh.jpg',70)
