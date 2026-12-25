# Hides: Rocketbox photo textures (MIT). healthy colour, infected colour, normal (+vein relief), and a data map: R ember eye, G roughness, B distance from the bite.
import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter
R='/home/claude/garage/';A=R+'tools/actors_tmp/an/';T=R+'raw/tx/';O=R+'tools/actors_tmp/b/';import os;N=int(os.environ.get('BN',1024));KP=N/1024;PRE=os.environ.get('PRE','');ONLY=os.environ.get('ONLY')
L=lambda f,s=N:np.asarray(Image.open(f).convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32)/255
def S(a,f,q=84,sub=2):Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(O+PRE+f,quality=q,subsampling=sub)
lum=lambda c:(c*[.299,.587,.114]).sum(-1,keepdims=True)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def blur(m,r):
    m=np.clip(m,0,1);m=m[...,0] if m.ndim==3 else m
    return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r*KP))).astype(np.float32)[...,None]/255
def tile(f,n=2):a=L(T+f,N//n);return np.tile(a,(n,n,1))
norm=lambda n:(lambda v:v/np.maximum(1e-4,np.linalg.norm(v,axis=-1,keepdims=True)))(n*2-1)
def raster(tri):
    out=np.zeros((N,N,4),np.float32);hit=np.zeros((N,N),bool);t=np.array(tri,np.float32).reshape(-1,3,6)
    for q in t:
        x,y=q[:,0]*N,q[:,1]*N;x0,x1,y0,y1=int(max(0,x.min()-2)),int(min(N-1,x.max()+2)),int(max(0,y.min()-2)),int(min(N-1,y.max()+2))
        if x1<=x0 or y1<=y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6:continue
        a=((y[1]-y[2])*(X-x[2])+(x[2]-x[1])*(Y-y[2]))/d;b=((y[2]-y[0])*(X-x[2])+(x[0]-x[2])*(Y-y[2]))/d;c=1-a-b;m=(a>-.12)&(b>-.12)&(c>-.12)
        for k in range(4):out[y0:y1+1,x0:x1+1,k][m]=(a*q[0,2+k]+b*q[1,2+k]+c*q[2,2+k])[m]
        hit[y0:y1+1,x0:x1+1]|=m
    out[~hit]=[.5,.6,0,0];return out
def dabs(v,scale=2):
    """vein lines, drawn at 2x and jittered into organic paths"""
    im=Image.new('L',(N*scale,N*scale));d=ImageDraw.Draw(im)
    for a,b,c,e,w in v:d.line((a*N*scale,b*N*scale,c*N*scale,e*N*scale),fill=255,width=max(1,int(round(w*scale*.62*KP))))
    im=im.filter(ImageFilter.GaussianBlur(1.6*KP*scale/2)).resize((N,N),Image.LANCZOS);m=np.asarray(im).astype(np.float32)/255
    # warp with a smooth noise so edges of the mesh do not show
    g=lum(tile('concrete_layers_02_diff.jpg',1));gx=blur(g,14)[...,0];gy=blur(np.rot90(g).copy(),14)[...,0];yy,xx=np.mgrid[0:N,0:N];sx=np.clip(xx+(gx-gx.mean())*150*KP,0,N-1).astype(int);sy=np.clip(yy+(gy-gy.mean())*150*KP,0,N-1).astype(int);return ss(.12,.62,m[sy,sx])[...,None]
CF={'pig':('Pig_pink',(.0085,.0108,.35)),'husky':('shepherd_dog',(.0125,.0100,0)),'xolo':('beagle',(.0056,.0112,0))}
crack=lum(tile('concrete_layers_diff.jpg',2));grit=lum(tile('concrete_floor_damaged_01_diff.jpg',2))
for n,(f,er) in CF.items():
    if ONLY and n!=ONLY:continue
    J=json.load(open(O+n+'_geo.json'));c=L(A+f+'_color.tga');nr=norm(L(A+f+'_bump.tga'));r=raster(J['tri']);H,SP,NY=r[...,0:1],r[...,1:2],r[...,2:3]
    V=dabs(J['veins']);yy,xx=np.mgrid[0:N,0:N]/N;eye=np.zeros((N,N,1),np.float32);sock=eye.copy()
    for ex,ey in J['eyes']:
        s=1 if ex<.5 else -1;a=er[2]*s;dx,dy=xx-ex,yy-ey;u=dx*np.cos(a)+dy*np.sin(a);v=-dx*np.sin(a)+dy*np.cos(a);q=np.sqrt((u/er[0])**2+(v/er[1])**2)[...,None];eye=np.maximum(eye,np.clip(1.12-q,0,1)**.8);sock=np.maximum(sock,np.exp(-(q/2.6)**2))
    l=lum(c);hi=l-blur(l,9)     # single hairs and pores
    h=c.copy()
    if n=='pig':h=h*np.array([1.09,.955,.95])
    dirt=ss(.42,.05,H+ (grit-grit.mean())*.55)*.72+ss(.05,-.85,NY)*.25+ss(.55,.75,crack/crack.max())*.10;dirt=np.clip(dirt,0,.8)*(1-sock*.8)
    k={'pig':1,'husky':.45,'xolo':.8}[n];h=h*(1-dirt*k)+(np.array([.27,.205,.15])*(.55+grit*1.1)+hi*.9)*dirt*k
    # infected
    if n=='pig':
        b=blur(l,9);mot=blur(crack,5);mot=(mot-mot.mean())*2.6;t=np.clip(.45+mot+(b-b.mean())*1.4,0,1)
        i=np.array([.36,.045,.105])*(1-t)+np.array([.86,.265,.375])*t;i=i*(.42+.58*ss(.12,.62,b))+hi*np.array([1.55,1.25,1.2]);i=i*(1-ss(.35,.0,H)*.45)
    else:
        g=lum(c);i=c*(1.25)-g*.25;i=i*np.array([1.02,.86,.86]);b=blur(l,9);
        if n=='xolo':i=i*(.55+.30*crack/crack.mean())*np.array([.86,.72,.72])   # white coat goes wet and flesh-toned
        else:i=i*np.array([.92,.78,.76])
        i=i+hi*.75
    i=i*(1-V*.86)+np.array([.055,.012,.035])*V*.86;halo=blur(V,5);i=i*(1-.42*halo*np.array([.7,1,.9]))
    i=i*(.74 if n=='pig' else .95)*(1-.90*sock)
    nv=nr.copy();Vb=blur(V,1.4)[...,0];gy,gx=np.gradient(Vb);nv[...,0]-=gx*1.6;nv[...,1]+=gy*1.6
    nv[...,:2]*=1.25;nv/=np.linalg.norm(nv,axis=-1,keepdims=True)
    wet=ss(.42,.70,blur(crack,8)/crack.max());rough=np.clip(.80-hi*1.2+dirt*.12-.22*wet,.42,.95);rough=np.where(sock>.86,.18,rough)
    S(h,n+'_col.jpg',84);S(i,n+'_inf.jpg',82);S(nv*.5+.5,n+'_nor.jpg',82,0);S(np.concatenate([eye,rough,np.clip(SP,0,1)],-1),n+'_rgh.jpg',84,0)
if ONLY:raise SystemExit
# biter: photographed leather + pitted rust relief = wet chitin
N=512;lc=np.asarray(Image.open(R+'tools/actors_tmp/fab/l0.png').convert('RGB').resize((N,N))).astype(np.float32)/255;rn=norm(L(T+'rusty_metal_04_nor_gl.jpg',N));rd=lum(L(T+'rusty_metal_04_diff.jpg',N));ra=L(T+'rusty_metal_04_arm.jpg',N)
b=lum(lc)/lum(lc).mean();q=rd/rd.mean();col=np.array([.185,.125,.105])*(b**1.6)*(.45+.55*q);S(col,'biter_col.jpg',84);v=rn.copy();v[...,:2]*=.8;v/=np.linalg.norm(v,axis=-1,keepdims=True);S(v*.5+.5,'biter_nor.jpg',82,0);S(np.concatenate([np.zeros((N,N,1)),np.clip(.20+.45*(ra[...,1:2]-.35),.14,.6),np.zeros((N,N,1))],-1),'biter_rgh.jpg',80)
