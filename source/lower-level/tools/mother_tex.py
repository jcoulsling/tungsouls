# The mother: Rocketbox Female_Adult_09 body (open cardigan, white blouse) with the head and hair of Business_Female_03. Cardigan re-dyed red with the real knit of
# Female_Adult_14 laid in, her denim on the trousers, hair to black, tanned skin, tired eyes. Backpack cloth from the stroller fabric scan.
import numpy as np
from PIL import Image, ImageFilter
R='/home/claude/garage/';A=R+'raw/av/';O=R+'tools/actors_tmp/'
def L(f,s=2048,m='RGB'):
    i=Image.open(f).convert(m);i=i if i.size[0]==s else i.resize((s,s),Image.LANCZOS);return np.asarray(i).astype(np.float32)/255
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def blur(m,r):return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def lum(c):return (c*[.299,.587,.114]).sum(-1)
def save(a,f,s=None,**k):
    i=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8));i=i.resize((s,s),Image.LANCZOS) if s else i;i.save(O+f,**k)
def seamless(p):
    h,w=p.shape[:2];q=np.roll(p,(h//2,w//2),(0,1));y,x=np.mgrid[0:h,0:w];d=np.minimum(np.minimum(x,w-1-x)/w,np.minimum(y,h-1-y)/h)*2;m=ss(.1,.5,d);m=m[...,None] if p.ndim==3 else m;return p*m+q*(1-m)
def tile(p,n=2048):h,w=p.shape[:2];r=np.tile(p,(n//h+1,n//w+1)+((1,) if p.ndim==3 else ()));return r[:n,:n]
B=A+'Female_Adult_09__f009_body_';K=A+'Female_Adult_14__f017_body_';H=A+'Business_Female_03__f016_'
c=L(B+'color.tga');n=L(B+'normal.tga')*2-1;sp=lum(L(B+'specular.tga'));k=L(K+'color.tga');kn=L(K+'normal.tga')*2-1;y,x=np.mgrid[0:2048,0:2048]/2048;l=lum(c);rb=c[...,0]-c[...,2]
card=ss(.028,.05,blur(rb,3))*(1-ss(.18,.24,blur(rb,3)))*(1-ss(.58,.66,blur(l,3)))
zone=((y>.285)&(y<.52))|((x>.33)&(x<.67)&(y<.93));zone&=~((y<.29)&((x<.345)|(x>.655)));zone&=~((y>.5)&((x<.31)|(x>.69)));card=blur(card*zone,1.5)
legs=blur((((x<.305)|(x>.695))&(y>.515)).astype(np.float32),1.5)
# knit: a clean patch of her old cardigan, made to repeat
py,px,ps=665,230,224;kp=lum(k[py:py+ps,px:px+ps]);kp=kp/blur(np.clip(kp,0,1),18).clip(.05);kt=tile(seamless(kp));knp=tile(seamless(kn[py:py+ps,px:px+ps]))
sh=l/np.median(l[card>.8]);wool=np.array([.43,.036,.044])*(np.clip(sh,.25,1.7)**.8)[...,None]*(np.clip(1+(kt-1)*1.7,.45,1.6))[...,None];wool+=np.array([.05,.02,.02])*np.clip(sh-1,0,1)[...,None]
# denim: same layout of the legs, so it is simply laid over
Y=np.clip(.565+(y-.52)/.48*.42,0,.999);X=np.where(x<.5,x/.305*.285,1-(1-x)/.305*.285);iy=(Y*2047).astype(int);ix=(np.clip(X,.012,.988)*2047).astype(int);d=k[iy,ix];fill=lum(d)<.06;med=np.median(d[(legs>.9)&~fill],0);d=np.where(fill[...,None],med,d);sl=l/max(1e-3,np.median(l[legs>.9]));den=d*np.array([1.75,1.75,1.85])*(.72+.28*np.clip(sl,0,2.5))[...,None]
white=(1-ss(.03,.06,np.abs(blur(rb,2))))*ss(.3,.45,blur(l,2))*((x>.33)&(x<.70)&(y>.5));wb=blur(white,1.5)
skin=ss(.14,.2,blur(rb,2))*ss(.35,.5,blur(l,2))*(1-card)
out=c*np.array([.95,.95,.97]);out=out*(1-wb[...,None])+np.clip(np.array([1.0,.985,.95])*(l*1.22+.03)[...,None],0,.93)*wb[...,None];tan=np.array([.93,.865,.80]);out=out*(1-skin[...,None])+out*tan*skin[...,None]
out=out*(1-card[...,None])+wool*card[...,None];out=out*(1-legs[...,None])+den*legs[...,None]
nn=n.copy();nn[...,:2]+=knp[...,:2]*1.15*card[...,None];nn[...,:2]*=(1-.35*legs)[...,None];nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
r=np.clip(.95-2.0*sp,.35,.98);r=r*(1-card)+.95*card;r=r*(1-legs)+.88*legs;rg=lambda r:np.stack([np.ones_like(r),r,np.zeros_like(r)],-1)
save(out,'mother_body_col.webp',quality=82,method=6);save(nn*.5+.5,'mother_body_nor.webp',quality=80,method=6);save(rg(r),'mother_body_rgh.jpg',1024,quality=72)
# head
for _n in('c','n','kn','k','nn','out','wool','den','d','card','legs','white','wb','skin','knp','kt','r','X','Y','iy','ix','sl','rb'):globals().pop(_n,None) # hand the memory back first
import subprocess,sys;subprocess.run([sys.executable,R+'tools/mother_face.py'],check=True);hair=np.load('/home/claude/garage/tools/actors_tmp/_hair.npy').astype(np.float32)/255;eye=np.load('/home/claude/garage/tools/actors_tmp/_inner.npy');HF=R+'raw_face/f013_head_' # her own face
h=L(H+'opacity_color.tga',1024,'RGBA');hl=lum(h[...,:3]);h[...,:3]=(hl*.80)[...,None]*np.array([.80,.80,.86]);Image.fromarray((np.clip(h,0,1)*255).astype(np.uint8),'RGBA').save(O+'mother_hair_col.webp',quality=86,alpha_quality=92)
f=L(O+'st_fab_col.jpg',512);fl=lum(f);fl/=fl.mean();save(np.array([.035,.215,.115])*fl[...,None]**1.2,'mother_bag_col.jpg',quality=82);save(np.array([.045,.045,.05])*fl[...,None]**1.4,'mother_strap_col.jpg',256,quality=80);save(L(O+'st_fab_nor.jpg',512),'mother_bag_nor.jpg',quality=82);hf=(np.arange(32)<16)[None,:,None]*np.ones((32,1,1));save(hf*[.62,.61,.60]+(1-hf)*[.016,.015,.016],'mother_wire_col.jpg',quality=95,subsampling=0);save(hf*[1,.26,1]+(1-hf)*[1,.22,0],'mother_wire_rgh.jpg',quality=95,subsampling=0);save(np.ones((8,8,3))*[1,.9,0],'mother_bag_rgh.jpg',quality=95)

# ---- the other one: the same head years ago. Hoodie and jeans of Male_Adult_20 dyed black and torn, his real stubble laid over her jaw, skin gone cold.
for _n in('n','sp','k','kn','card','zone','legs','kp','kt','knp','sh','wool','X','Y','iy','ix','d','fill','sl','den','white','wb','skin','out','nn','r','o','g','hc','h','hl','face','m','dx','dy','iris','lip'):globals().pop(_n,None) # 2048 floats: hand the memory back before the second character
rng=np.random.default_rng(5)
def noise(q,s=2048):return np.asarray(Image.fromarray((rng.random((q,q))*255).astype(np.uint8)).resize((s,s),Image.BICUBIC)).astype(np.float32)/255
fb=sum(noise(q)*a for q,a in((24,.35),(70,.3),(200,.2),(620,.15)))
D=A+'Male_Adult_20__m027_';b=L(D+'body_color.tga');bn=L(D+'body_normal.tga');bl=lum(b)
hood=((x>.32)&(x<.68)&(y<.77))|((x>.30)&(x<.70)&(y>.765)&(y<.80+(np.minimum(x,1-x)-.305)*1.13))|(((x<.32)|(x>.68))&(y>.44)&(y<.705));hood[(y>.70)&((x<.30)|(x>.70))]=0
jean=((x<.31)|(x>.69))&(y<.445);shoe=(y>.70)&(((x>.215)&(x<.42))|((x>.58)&(x<.785)))&(~hood);skn=~(hood|jean|shoe)
o=np.zeros_like(b);h=np.clip(bl/.17,.2,2.2);o[hood]=(np.array([.030,.029,.034])*(h**1.25)[...,None]*(.75+.6*fb)[...,None])[hood];o[hood]+=(np.array([.075,.066,.055])*(ss(.56,.72,fb)*.5)[...,None])[hood]
o[jean]=(b*np.array([.42,.40,.40])*(.6+.7*fb)[...,None])[jean];o[shoe]=(b*.35)[shoe];g=bl[...,None];cold=(g+(b-g)*.34)*np.array([.80,.86,.88]);dirt=ss(.52,.70,fb)[...,None];o[skn]=(cold*(1-dirt*np.array([.45,.5,.55])))[skn]
# a print once, scraped off
u,v=(x-.5)/.095,(y-.545)/.055;sk=np.asarray(Image.fromarray((rng.random((1300,60))*255).astype(np.uint8)).resize((2048,2048),Image.BICUBIC).rotate(24)).astype(np.float32)/255;scr=np.clip(1-(np.abs(u)**3+np.abs(v)**3),0,1)**.6*ss(.50,.66,sk*.55+fb*.45);o+=(np.array([.20,.010,.015])*(scr*hood*.6)[...,None])
al=np.ones((2048,2048),np.float32);rag=fb*.6+noise(330)*.4;edge=lambda d,w:ss(0,1,d/w)
hem=np.minimum(np.where((y>.60)&(y<.764)&(x>.32)&(x<.68),(.757-y)/.075,9),np.where((y<.2)&(x>.32)&(x<.68),(y-.018)/.075,9));cuff=np.where(((x<.32)|(x>.68))&(y>.55)&(y<.71),(.703-y)/.07,9);e=np.minimum(hem,cuff);al[(hood)&(rag>.40+.55*np.clip(e,0,1))]=0
for cx,cy,a,w,t in((.41,.17,.085,.012,.5),(.57,.12,.07,.010,-.4),(.60,.25,.05,.010,.9),(.40,.60,.075,.011,.35),(.585,.47,.055,.009,-.7),(.44,.42,.04,.008,.2),(.13,.55,.07,.010,.15),(.19,.62,.06,.012,-.25),(.86,.52,.07,.011,.2),(.80,.63,.06,.010,-.1),(.13,.27,.06,.011,.1),(.87,.25,.055,.013,-.15)):
    X=(x-cx)*np.cos(t)+(y-cy)*np.sin(t);Y=-(x-cx)*np.sin(t)+(y-cy)*np.cos(t);d=(X/a)**2+(Y/w)**2;al[(d+(rag-.5)*2.4)<.75]=0;fr=np.exp(-np.clip(d-.7,0,9)*.7);o+=np.array([.05,.05,.052])*(fr*(noise(700)>.6)*.8)[...,None]
al=np.where(hood|jean,blur(al,1),1);save(np.dstack([o,al]),'dark_body_col.webp',1536,quality=80,alpha_quality=80,method=6);save(bn,'dark_body_nor.jpg',1024,quality=82)
sp=lum(L(D+'body_specular.tga'));r=np.clip(.96-1.2*sp,.4,.98);r[hood]=.97;r[skn]=np.clip(r[skn]-.12,.35,1);save(rg(r),'dark_body_rgh.jpg',768,quality=70)
Image.fromarray((hood*255).astype(np.uint8)).resize((256,256)).tobytes() and open(O+'dark_hood.raw','wb').write(Image.fromarray((hood*255).astype(np.uint8)).resize((256,256)).tobytes())
c=L(HF+'color.tga');l=lum(c);m=L(D+'head_color.tga');ml=lum(m);ml=np.roll(ml,int(.0053*2048),0) # her face, his beard; mouths laid on each other
# her own brows, laid lower, straighter and half as thick again (colour and relief move together)
ax_=np.abs(x-.5);t_=np.clip((ax_-.018)/.082,0,1);yc0=.2515-.0062*np.sin(np.pi*np.clip(t_*.80+.05,0,1))+.0065*ss(.62,1,t_);yc1=.2558-.0012*np.sin(np.pi*t_)+.0030*ss(.75,1,t_);dv=y-yc1
wv=ss(.030,.012,np.abs(dv-.002))*ss(-.004,.012,ax_-.006)*ss(.125,.108,ax_);sy=np.clip(((y+((yc0+dv/1.32)-y)*wv)*2048),0,2046);i0=sy.astype(int);f0=(sy-i0)[...,None];ix_=(x*2048).astype(int)
wp=lambda q:q[i0,ix_]*(1-f0)+q[i0+1,ix_]*f0
c=wp(c);l=lum(c);brw=blur(np.clip((blur(l,26)-blur(l,3))/.13,0,1),2)*ss(.014,.007,np.abs(dv))*ss(.125,.108,ax_)*ss(.008,.018,ax_);hn=wp(L(HF+'normal.tga'));hn[...,:2]=.5+(hn[...,:2]-.5)*1.12;save(hn,'dark_face_nor.jpg',1024,quality=84);del hn
base=np.median(ml[(np.abs(x-.5)<.12)&(y>.33)&(y<.37)]);ratio=np.clip(ml/base,.2,1.25);yj=(y-.52)/.17;jaw=np.clip(1-((x-.5)/.25)**4,0,1)*ss(.37,.42,y+.10*np.abs(x-.5)*2)*(1-ss(.56,.66,y));lipz=np.exp(-(((x-.5)/.060)**4+((y-.4068)/.0195)**4));jaw*=1-lipz
g=l[...,None];q=(g+(c-g)*.30)*np.array([.86,.92,.93]);hf=ml/blur(ml,7).clip(.05);st=np.clip(1-(1-np.minimum(ratio,1))*1.25,.25,1)*np.clip(hf**2.2,.5,1.3);grain=1-.34*(noise(1500)>.60);q*=(1-jaw[...,None]*(1-(st*grain)[...,None]*np.array([.80,.86,.92])))
for ex in(.4335,.5665):
    d=((x-ex)/.050)**2+((y-.283)/.036)**2;q*=1-(np.exp(-d*1.1)*.86)[...,None]*np.array([.93,1,.96]);tear=np.exp(-((x-ex+.004*np.sin(y*160))/.006)**2)*ss(.29,.32,y)*(1-ss(.36,.47,y))*(.5+noise(90));q*=1-np.clip(tear,0,1)[...,None]*.55
q*=1-(ss(.55,.72,fb)*.35)[...,None];q=q*(1-lipz[...,None]*np.array([.42,.46,.40]));vein=ss(.985,1.0,1-np.abs(noise(46)-.5)*1.1)*ss(.45,.6,noise(9));q*=1-(vein*.30)[...,None]*np.array([1,.75,.55])
q=q*(1-(brw*.70)[...,None])+np.array([.030,.029,.033])*(brw*.70)[...,None]
hh=(l*.30)[...,None]*np.array([.80,.82,.90]);er=np.hypot(x-.2642,y-.9326);ec=c.copy();ec*=np.where(er<.0195,.10,1)[...,None];ec=np.where(((er>=.0195)&(er<.09))[...,None],ec*np.array([1.0,.80,.74])*(1-.5*ss(.03,.08,er))[...,None],ec);ec[(er<.0060)]=[.95,.93,.88]
nape=ss(.37,.27,np.minimum(x,1-x))*ss(.46,.50,y)*(1-ss(.64,.76,y))*(~eye);q=q*(1-(nape*(1-hair)*.96)[...,None]) # wet hair stuck down the nape
q=np.where(eye[...,None],np.where((x>.16)[...,None],ec,c*.45),q*(1-hair[...,None])+hh*hair[...,None]);em=np.zeros((2048,2048,3));em[eye&(er<.0062)]=[1,.62,.42];em[eye&(er>=.0062)&(er<.0195)]=[.16,.02,.01];save(em,'dark_head_em.jpg',512,quality=90);save(q,'dark_head_col.webp',1536,quality=84,method=6);sp=lum(L(HF+'specular.tga'));save(rg(np.clip(.60-1.1*sp,.25,.9)*(1-np.maximum(hair,nape))+np.maximum(hair,nape)*.97),'dark_head_rgh.jpg',768,quality=72)
# black polish put on badly: ridged nail showing through where it has chipped, and polish on the skin round it
n0=np.random.default_rng(3);s=256;yy,xx=np.mgrid[0:s,0:s]/s;f=lambda q:np.asarray(Image.fromarray((n0.random((q,q//2+1))*255).astype(np.uint8)).resize((s,s),Image.BICUBIC)).astype(np.float32)/255
nz=f(9)*.45+f(26)*.35+f(80)*.2;chip=ss(.56,.585,nz+.22*ss(.62,1,yy)+.10*ss(.16,0,yy));ridge=.88+.12*np.sin(xx*150);na=np.array([.40,.33,.20])*ridge[...,None]*(.6+.6*f(40))[...,None];po=np.array([.012,.011,.014])*np.ones((s,s,1));save(po*(1-chip[...,None])+na*chip[...,None],'dark_nail_col.jpg',quality=88);save(rg(.16*(1-chip)+.62*chip),'dark_nail_rgh.jpg',quality=85)

# hanging hair: strands from the hair in the head scan, drawn out long, with a relief of their own and slits that open toward the ends
S=1024;src=Image.open(H+'head_color.tga').convert('RGB').crop((40,330,440,1010)).resize((S,S*2),Image.BICUBIC).crop((0,300,S,300+S));a=np.asarray(src).astype(np.float32)/255;l=lum(a);l=l/blur(l,40).clip(.02)
rn=np.random.default_rng(11);yy,xx=np.mgrid[0:S,0:S]/S;wx=xx+.012*np.sin(yy*5+xx*9)+.006*np.sin(yy*13+xx*31)
def st(q,o=0):v=np.interp(np.linspace(0,q,8192)%q,np.arange(q+1),np.append(rn.random(q),0));return v[np.clip(((wx+o*yy)*8191).astype(int),0,8191)]
b=st(60)*.35+st(170)*.35+st(420)*.3;c=np.clip((l-1)*.8+1,.3,2)*(.35+1.3*b**1.5);col=np.array([.024,.024,.029])*c[...,None]*1.25
g=st(34)*.45+st(95,.01)*.35+st(260)*.2;al=(g>(.02+.60*ss(.10,1.0,yy)**.9)).astype(np.float32)*(yy<.985+0*xx);al=np.where(yy<.06,1,al)
hgt=blur(b,1);nx=np.gradient(hgt,axis=1)*11;nv=np.dstack([-nx,np.zeros_like(nx),np.ones_like(nx)]);nv/=np.linalg.norm(nv,axis=-1,keepdims=True)
Image.fromarray((np.clip(np.dstack([col,blur(al,.6)]),0,1)*255).astype(np.uint8),'RGBA').save(O+'dark_long_col.webp',quality=82,alpha_quality=85,method=6);save(nv*.5+.5,'dark_long_nor.jpg',quality=78)

# the locks themselves (cards of tools/hair.mjs)
# the bit of chest that belongs to the body takes the tone of the neck above it
from PIL import Image as _I
_h=np.asarray(_I.open(O+'mother_head_col.webp').convert('RGB').resize((1024,1024))).astype(np.float32);_b=np.asarray(_I.open(O+'mother_body_col.webp').convert('RGB')).astype(np.float32);_n=_b.shape[0];_y,_x=np.mgrid[0:_n,0:_n]/_n
_t=np.median(_h[int(.74*1024):int(.80*1024),int(.47*1024):int(.53*1024)].reshape(-1,3),0);_m=((np.abs(_x-.5)<.045)&(_y>.455)&(_y<.575)&(_b[...,0]-_b[...,2]>28)&(_b[...,1]>_b[...,0]*.5)).astype(np.float32);_s=np.median(_b[_m>.5],0);print('neck',_t,'chest',_s)
from scipy.ndimage import gaussian_filter as _g
_m=_g(_m,3)[...,None];_I.fromarray(np.clip(_b*(1-_m)+_b*(_t*np.array([.97,.93,.92])/_s)*_m,0,255).astype(np.uint8)).save(O+'mother_body_col.webp',quality=82,method=6)
