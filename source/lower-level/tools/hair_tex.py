# Strand atlas for hair cards. Every lock is drawn as a bundle of tapering wisps, and every wisp is a strip of REAL hair: the Rocketbox f016 (black bob),
# f009 (pony tail) and f017 (layered cut) scans, straightened. Root at the top of a cell, points at the bottom; 8 x 2 cells (hair.mjs CELLS says which is which).
#   python3 tools/hair_tex.py OUT_PREFIX [--col r,g,b] [--size 1024] [--wet 0..1] [--seed 7]     (col = sRGB of the hair body, wet = clumped and glossy)
# writes _col.webp (rgb + coverage-safe alpha), _nor.jpg (strand + lock relief), _rgh.jpg (R: highlight shift per strand, G: roughness)
import sys,argparse,numpy as np
from PIL import Image,ImageFilter
ap=argparse.ArgumentParser();ap.add_argument('out');ap.add_argument('--col',default='.080,.074,.078');ap.add_argument('--size',type=int,default=1024);ap.add_argument('--wet',type=float,default=0);ap.add_argument('--seed',type=int,default=7);ap.add_argument('--src',default='/home/claude/garage/raw/av/');ap.add_argument('--q',type=int,default=80);ap.add_argument('--var',type=float,default=1)
a=ap.parse_args();rng=np.random.default_rng(a.seed);CW,CH=128,512
def ss(p,q,x):t=np.clip((x-p)/(q-p),0,1);return t*t*(3-2*t)
def G(m,r,ax=None):
    if ax is None:return np.asarray(Image.fromarray(m.astype(np.float32),'F').filter(ImageFilter.GaussianBlur(r)))if 0 else G(G(m,r,0),r,1)
    k=np.arange(-int(3*r)-1,int(3*r)+2);k=np.exp(-k*k/(2*r*r));k/=k.sum();return np.apply_along_axis(lambda v:np.convolve(np.pad(v,len(k)//2,mode='reflect'),k,'valid'),ax,m)
def lum(f,box,rot=0,wh=(420,900)):
    i=Image.open(a.src+f).convert('RGB').crop(box)
    if rot:i=i.rotate(rot,expand=True)
    l=np.asarray(i.resize(wh,Image.LANCZOS)).astype(np.float32).mean(-1)/255;return l
# straight stretches of scanned hair, roots up
SRC=[lum('Business_Female_03__f016_head_color.tga',(150,330,470,960)),lum('Business_Female_03__f016_head_color.tga',(230,420,560,900)),lum('Female_Adult_09__f009_opacity_color.tga',(820,110,930,640)),lum('Female_Adult_09__f009_opacity_color.tga',(1395,110,1500,620)),
 lum('Female_Adult_14__f017_opacity_color.tga',(1530,300,1950,500),90),lum('Female_Adult_14__f017_opacity_color.tga',(960,740,1330,960),-90),lum('Female_Adult_09__f009_opacity_color.tga',(1100,300,1240,740),180)]
S=[]
for l in SRC:
    l=l/np.maximum(G(l,34),.01);hi=l/np.maximum(G(l,7,1),.02) # even out the light of the photograph, keep strands and small locks
    l=.8*G(l,13,0)+.2*l;hi=.88*G(hi,17,0)+.12*hi # drawn out along the hair: combed, not felted
    s=.5*(l-l.mean())/l.std()+.6*(hi-hi.mean())/hi.std();S.append(np.clip(s,-2.2,2.8))
K=dict( # wisps, spread at root / tip, first split, tip length range, wisp width, stray strands
 body=(9,.80,.80,.56,(.74,1.0),.30,3),lock=(6,.70,.44,.52,(.76,1.0),.33,4),point=(4,.60,.16,.75,(.86,1.0),.36,4),fringe=(6,.80,.74,.42,(.66,1.0),.29,4),fly=(3,.30,.62,.2,(.8,1.0),.075,2),under=(9,.92,.94,.80,(.84,1.0),.36,0))
LAY=['body','body','body','lock','lock','lock','point','point', 'under','body','fringe','fringe','fringe','lock','point','fly']
y,x=np.mgrid[0:CH,0:CW].astype(np.float32);v=(y+.5)/CH;u=(x+.5)/CW
H=np.zeros((CH*2,CW*8),np.float32);T=np.zeros_like(H);A=np.zeros_like(H);D=np.zeros_like(H);SH=np.zeros_like(H)
for c,k in enumerate(LAY):
    n,sr,st,sp,(l0,l1),ww,stray=K[k];h=np.full((CH,CW),-1.,np.float32);t=np.zeros_like(h);al=np.zeros_like(h);sh=np.zeros_like(h)
    bend=rng.uniform(-.10,.10)*(0 if k=='under' else 1);wis=[]
    for i in range(n):f=(i+.5)/n-.5+rng.uniform(-.25,.25)/n;wis.append((f*sr,f*st+rng.uniform(-.05,.05),ww*rng.uniform(.8,1.2),rng.uniform(l0,l1)-(abs(f)*.10 if k!='under'else 0),0))
    for i in range(stray+int(a.wet*3)):f=rng.uniform(-.5,.5);wis.append((f*sr*.9,np.clip(f*1.5,-.6,.6)*max(st,.5)+rng.uniform(-.1,.1),.052,rng.uniform(.72,1),1))
    rng.shuffle(wis)
    for(f0,f1,w,L,thin)in wis:
        s=np.clip(v/L,0,1);q=ss(.05,1,s);cx=.5+(f0+(f1-f0)*q)+bend*np.sin(s*3.1)+rng.uniform(-.05,.05)*s*s+rng.uniform(-.016,.016)*np.sin(s*rng.uniform(5,10)+rng.uniform(0,6));cx=np.clip(cx,.045,.955)
        if thin:hw=w*.5*(1-.55*s**3)
        else:hw=w*.5*(1-ss(sp*.55,1.0,s)*(.86 if k!='under'else .35))*(1-a.wet*.35*ss(.2,.8,s))
        hw=np.maximum(hw,.017)*(1-ss(.86,1,v/L)*.85);d=(u-cx)/np.maximum(hw,1e-3);m=S[rng.integers(len(S))]
        # strand map: columns run with the wisp, squeezed as it tapers less than it does so hairs run off the edge
        sx=rng.uniform(70,350);col=np.clip(sx+(u-cx)*CW*(1.15+.6*s)*1.3,2,417);row=np.clip((v*.86+rng.uniform(.0,.12))*899,0,898);st_=m[row.astype(int),col.astype(int)]
        frag=.16*(1-thin)*ss(.0,.55,s)*st_ ; ins=(np.abs(d)<1+frag-.10*(1-thin))&(v<L)
        round_=np.sqrt(np.clip(1-(d*.92)**2,0,1));z=rng.uniform(0,.8)+(.5 if thin else 0)+round_*.55+st_*.05
        over=ins&(z>h);h[over]=z[over];tone=rng.uniform(-.55,.55)*(1-thin)+.25*thin;t[over]=(st_*(1 if not thin else .4)+tone-.9*(1-round_))[over];al[ins]=1;sh[over]=(st_*.30+tone*.5)[over]
    # the root end breaks up instead of ending in a ruled line
    root=S[c%7][:CH,20+c*7:20+c*7+CW];al[(v<.035+.022*root)]=0
    if k=='under':al[(v<.8)&(v>.05)&(u>.03)&(u<.97)]=1
    edge=np.minimum(u,1-u)<.012;al[edge]=0
    r,q=divmod(c,8);b=(slice(r*CH,r*CH+CH),slice(q*CW,q*CW+CW));miss=h<0
    # colour runs on under the holes, so mip levels never bleed grey in
    t[miss]=(S[c%7][:CH,60:60+CW]*.6-.6)[miss];hh=h.copy();hh[miss]=0;H[b]=hh;T[b]=t;A[b]=al;SH[b]=sh
# coverage: thin parts get a little more body than one texel, and alpha is a soft field round the edge so .42 holds through the mip chain
A=np.clip(G(A,.75)*1.28,0,1)
V=np.tile(np.concatenate([v,v],0),(1,8));k=np.exp(np.clip(T,-2.4,2.4)*.62*a.var)*(.62+.38*ss(0,.35,V))*(1+.10*ss(.6,1,V));base=np.array([float(q)for q in a.col.split(',')]);lin=(base**2.2)*k[...,None];warm=(1+np.array([.10,0,-.08])*np.clip(SH,-1,1)[...,None]);rgb=np.clip(lin*warm,0,1)**(1/2.2)
hs=G(H,1.1)*7+G(T,.6,1)*.85;nx=-np.gradient(hs,axis=1)*.62;ny=-np.gradient(G(hs,2,0),axis=0)*.25;n=np.dstack([nx,-ny,np.ones_like(nx)]);n/=np.linalg.norm(n,axis=-1,keepdims=True)
rg=np.clip((.43-.05*T)*(1-.42*a.wet),.16,.9);R=np.dstack([np.clip(.5+.30*SH,0,1),rg,0*rg])
def sv(m,f,s,**kw):i=Image.fromarray((np.clip(m,0,1)*255+.5).astype(np.uint8));i=i if i.size[0]==s else i.resize((s,s),Image.LANCZOS);i.save(a.out+f,**kw)
sv(np.dstack([rgb,A]),'_col.webp',a.size,quality=a.q,alpha_quality=88,method=6);sv(n*.5+.5,'_nor.jpg',a.size if a.size<1024 else 1024,quality=74);sv(R,'_rgh.jpg',a.size//2,quality=72)
if __name__=='__main__':
    import os;print('hair_tex',a.out,[os.path.getsize(a.out+q)//1024 for q in('_col.webp','_nor.jpg','_rgh.jpg')],'KB, coverage per cell',[round(float((A[(i//8)*CH:(i//8+1)*CH,(i%8)*CW:(i%8+1)*CW]>.42).mean()),2)for i in range(16)])
