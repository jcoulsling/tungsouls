# Her face: skin, brows, lips and eyes of Rocketbox Sports_Female_02 (f013), warmed to a tan, evened, a blush, tired lower lids, dark brown eyes drawn new.
# Landmarks in uv: eyes (.431,.284) (.569,.284), brows y .247, nostrils y .353, mouth (.5,.406), eyeball sheet round (.2642,.9326).
import numpy as np
from PIL import Image, ImageFilter
R='/home/claude/garage/';F=R+'raw_face/f013_head_';O=R+'tools/actors_tmp/';N=2048
L=lambda f:np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def blur(m,r):
    q=8 if r>=24 else 1;i=Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8));w=i.size;i=i.resize((w[0]//q,w[1]//q),Image.BOX) if q>1 else i;i=i.filter(ImageFilter.GaussianBlur(r/q));return np.asarray(i.resize(w,Image.BICUBIC)).astype(np.float32)/255
def slow(m,r,q=16): # wide blur in floats, at a sixteenth
    from scipy.ndimage import gaussian_filter,zoom
    return np.clip(zoom(gaussian_filter(m.reshape(N//q,q,N//q,q).mean((1,3)),r/q),q,order=1),0,None).astype(np.float32)
lum=lambda c:(c*np.array([.299,.587,.114],np.float32)).sum(-1)
def save(a,f,s=None,**k):
    i=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8));(i.resize((s,s),Image.LANCZOS) if s else i).save(O+f,**k)
g=lambda u,v,a,b:np.exp(-(((x-u)/a)**2+((y-v)/b)**2))
c=L(F+'color.tga');n=L(F+'normal.tga');sp=lum(L(F+'specular.tga'));y,x=np.mgrid[0:N,0:N].astype(np.float32)/N;l=lum(c)
inner=((x<.155)&(y>.60))|((x<.31)&(y>.775))
brow=(np.abs(np.abs(x-.5)-.068)<.052)&(y>.232)&(y<.330)
nose=(np.abs(x-.5)<.045)&(y>.31)&(y<.375)
hair=(1-ss(.20,.36,blur(l,2)))*(y<.56);hair[brow|nose]=0;hair[y>.60]=np.where((~inner)&(x>.36),1,0)[y>.60]*(1-ss(.2,.36,blur(l,2)))[y>.60];hair=np.where(inner,0,hair)
np.save(O+'_hair.npy',(hair*255).astype(np.uint8));np.save(O+'_inner.npy',inner)
open(O+'mother_hair.raw','wb').write(Image.fromarray((hair*255).astype(np.uint8)).resize((256,256),Image.BOX).tobytes())
sk=(1-ss(.02,.25,hair))*(~inner)
lu=np.clip(np.abs(x-.5012)/.0485,0,1);ls_=y-.4068;lipm=blur(np.where(ls_<0,ss(.0030,-.0012,-ls_-.0178*(1-lu**2.2)**.8),ss(.0030,-.0012,ls_-.0180*(1-lu**2.0)))*(lu<1),2)
# even skin: take out half of the slow colour drift (yellow temples, red patches), keep all pores and shading
w=sk*(1-lipm)*(~brow)*(~nose);W=slow(w,44);ch=np.stack([slow(c[...,k]/(l+.02)*w,44)/(W+1e-4) for k in range(3)],-1)
ref=np.array([np.median(ch[...,k][(w>.9)&(y>.30)&(y<.45)&(np.abs(x-.5)<.16)]) for k in range(3)]);ev=1+((ref/np.clip(ch,.2,3))**.6-1)*ss(.15,.5,W)[...,None]
o=c*(1+(ev-1)*(sk*(1-lipm))[...,None])
o*=np.array([.975,.895,.845])                    # tan
jaw=ss(.44,.50,y)*(1-ss(.52,.60,y))*np.clip(1-np.abs(x-.5)/.3,0,1);o*=1+(.16*jaw*sk)[...,None] # painted shadow under the jaw lifted, the light does that
# blush: cheeks and across the nose, a breath on chin and lids
bl=.95*(g(.405,.352,.052,.034)+g(.595,.352,.052,.034))+.62*g(.5,.332,.030,.024)+.16*g(.5,.455,.03,.018)+.25*(g(.431,.268,.03,.010)+g(.569,.268,.03,.010))
bl=np.clip(bl*.85,0,1)*sk*(1-lipm);o*=1-bl[...,None]*np.array([-.035,.115,.105])
# tired: a soft plum half-moon below each eye, nothing sharp
for s in(-1,1):
    X=(x-.5-s*.066)/.030;t=np.exp(-X**2*1.3)*np.exp(-((y-.312-.004*(1-X*X))/.0085)**2)*sk;o*=1-t[...,None]*np.array([.10,.165,.125])
# lashes are shaped in the mesh; a thin warm shade at the root only
nos=g(.486,.3535,.0125,.0095)+g(.516,.3535,.0125,.0095);nos=np.clip(nos*1.5,0,1)*ss(.12,.32,.62-l+.0*x);o*=1-.75*nos[...,None]
o=o+(lum(o)[...,None]-o)*.10*sk[...,None]
# lips: her own, less pink, corners soft
lg=lum(o);m_=np.median(lg[lipm>.8]);up=ss(.4075,.4045,y);lc=np.array([.665,.405,.35])*((lg/m_)**.8*(1+.16*up))[...,None];o=o*(1-.62*lipm[...,None])+lc*.62*lipm[...,None]
# brows: a little fuller and as dark as her hair
bz=((np.abs(np.abs(x-.5)-.068)<.052)&(y>.236)&(y<.268)).astype(np.float32);bz=blur(bz,6);hf=np.clip((blur(l,14)-l)/.30,0,1);bs=blur(np.clip((blur(l,26)-blur(l,5))/.12,0,1),4)*bz;d=np.clip(hf*bz*1.0*0+bs*.30,0,.6);o=o*(1-d[...,None])+np.array([.055,.043,.04])*d[...,None]
hc=(l*.55)[...,None]*np.array([.86,.82,.86])
o=o*(1-hair[...,None])+hc*hair[...,None]
# eyes
ex,ey=.2642,.9326;er=np.hypot(x-ex,y-ey)*N;an=np.arctan2(y-ey,x-ex);eye=(er<175)&(x>.155);Ri=37.
rng=np.random.default_rng(4);fb=rng.random(1440);fb=np.convolve(np.r_[fb,fb,fb],np.hanning(9)/4,'same')[1440:2880];fa=fb[((an/(2*np.pi)+.5)*1439).astype(int)];fa2=np.roll(fb,333)[((an/(2*np.pi)+.5)*1439+er*.6).astype(int)%1440]
r=er/Ri;ir=1-ss(.93,1.05,r);pu=1-ss(.40,.46,r);col=np.array([.150,.075,.036]);warm=np.array([.300,.155,.066])
fib=.72+.40*(fa*.6+fa2*.4);k=(ss(.40,.55,r)*(1-ss(.60,.95,r)))[...,None]
I=(col*(1-k*.60)+warm*k*.60)*fib[...,None];I*=(1-.70*ss(.80,1.0,r))[...,None];I*=(1+.40*ss(-.2,.9,(y-ey)*N/Ri)-.32*ss(.0,.9,-(y-ey)*N/Ri))[...,None];I=I*(1-pu[...,None])+np.array([.006,.005,.005])*pu[...,None]
wl=blur(np.clip(l,0,1),9);wh=np.array([.640,.585,.550])*(1-.40*ss(1.5,3.4,r))[...,None]*(1+.5*np.clip(l-wl,-.12,.05))[...,None];wh*=1-ss(1.6,3.2,r)[...,None]*np.array([.02,.16,.18])
wh*=1-(.20*np.exp(-((r-1.0)/.16)**2))[...,None]
E=wh*(1-ir[...,None])+I*ir[...,None];E*=(1-.40*ss(.2,2.6,-(y-ey)*N/Ri))[...,None]  # the lid's shade on the ball
lc_=np.where((er>112)[...,None],np.array([.40,.20,.17]),E);o=np.where(eye[...,None],np.where((er>112)[...,None],E*(1-ss(112,150,er))[...,None]+np.array([.40,.20,.17])*ss(112,150,er)[...,None],E),o)
o[inner&(~eye)]*=.42 # the mouth is dark inside
save(o,'mother_head_col.webp',quality=86,method=6)
n2=n.copy()
# the finer mesh carries the form now, so most of the slow part of the relief goes (it showed the triangles); pores and creases stay
from scipy.ndimage import gaussian_filter
for k in(0,1):n2[...,k]=.5+((n[...,k]-.5)-.65*(gaussian_filter(n[...,k],14)-.5)*(1-.6*lipm))*(1-.55*g(.5,.381,.022,.010))
e2=eye&(er<150);n2[e2]=[.5,.5,1]
save(n2,'mother_face_nor.jpg',1024,quality=88)
hp=blur(np.clip(.5+(l-blur(l,6))*1.2,0,1),1)-.5
rg=.60-.55*np.clip(sp,0,.4)+.10*bl-.05*g(.5,.30,.02,.09)-hp*.25;rg=rg*(1-lipm)+(.44-.1*sp)*lipm;rg=np.clip(rg,.34,.9)*(1-hair)+hair*.86;rg=np.where(nos>.3,1,rg);rg=np.where(eye&(er<120),.14,rg);rg=np.where(inner&(~eye),.8,rg)
save(np.stack([np.ones_like(rg),rg,np.zeros_like(rg)],-1),'mother_head_rgh.jpg',1024,quality=80)
q=(y>.49)&(y<.62)&(np.abs(x-.5)<.12)&(hair<.05);print('chest skin sRGB',[round(float(np.median(o[...,k][q])),3) for k in range(3)])
