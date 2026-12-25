# the owner's own photo of the real wall (West Mall Centre, P1) -> seamless painted concrete: colour, normal, arm
import cv2,numpy as np
im=cv2.imread('/mnt/user-data/uploads/911c9cbe-image.jpg').astype(np.float32)
P=[im[2010:2570,10:1440],im[10:255,10:1440]]
out=[]
for p in P:
    p=cv2.resize(p,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA);lo=cv2.GaussianBlur(p,(0,0),60);out.append(p-lo)      # flatten the phone's lighting
mean=np.median(im[2010:2570,10:1440].reshape(-1,3),0);rng=np.random.default_rng(3)
B,O=130,40;N=1024;step=B-O;n=int(np.ceil(N/step))+1;C=np.zeros((n*step+B,n*step+B,3),np.float32)
def cut(e):
    M=e.copy()
    for i in range(1,len(e)): M[i]+=np.minimum(np.minimum(np.r_[1e9,M[i-1,:-1]],M[i-1]),np.r_[M[i-1,1:],1e9])
    m=np.zeros_like(e);j=int(np.argmin(M[-1]))
    for i in range(len(e)-1,-1,-1):
        m[i,j:]=1
        if i: a=max(0,j-1);j=a+int(np.argmin(M[i-1,a:j+2]))
    return m
for y in range(n):
    for x in range(n):
        best=None
        for _ in range(60):
            s=out[0] if rng.random()<.75 else out[1];a=rng.integers(0,s.shape[0]-B);b=rng.integers(0,s.shape[1]-B);q=s[a:a+B,b:b+B];c=C[y*step:y*step+B,x*step:x*step+B];e=0
            if x:e+=((q[:,:O]-c[:,:O])**2).sum()
            if y:e+=((q[:O]-c[:O])**2).sum()
            if best is None or e<best[0]:best=(e,q)
        q=best[1];c=C[y*step:y*step+B,x*step:x*step+B];m=np.ones((B,B),np.float32)
        if x:m[:,:O]*=cut(((q[:,:O]-c[:,:O])**2).sum(2))
        if y:m[:O]*=cut(((q[:O]-c[:O])**2).sum(2).T).T
        m=cv2.GaussianBlur(m,(0,0),1)[...,None] if (x or y) else m[...,None];C[y*step:y*step+B,x*step:x*step+B]=c*(1-m)+q*m
R=C[:N+80,:N+80].copy();w=np.linspace(0,1,80,dtype=np.float32)
T=R[:N].copy();T[:80]=R[:80]*w[:,None,None]+R[N:N+80]*(1-w[:,None,None]);U=T[:,:N].copy();U[:,:80]=T[:,:80]*w[None,:,None]+T[:,N:N+80]*(1-w[None,:,None])
col=np.clip(U+mean,0,255);g=cv2.cvtColor(np.clip(U+128,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
h=cv2.GaussianBlur(np.minimum(g,.52),(0,0),1.1);k=lambda v,a:np.roll(v,a,1);dx=(np.roll(h,-1,1)-np.roll(h,1,1))*5;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*5
nn=np.dstack([-dx,dy,np.ones_like(h)]);nn/=np.linalg.norm(nn,axis=2,keepdims=True)
pit=np.clip((.47-h)*7,0,1);arm=np.dstack([np.zeros_like(h),np.clip(.62+pit*.35-(g-.5)*.4,0,1),1-pit*.7])  # B metal, G rough, R ao
D='assets/tx/sfu_wall_';cv2.imwrite(D+'diff.jpg',col,[1,86]);cv2.imwrite(D+'nor_gl.jpg',(nn[...,::-1]*.5+.5)*255,[1,82]);cv2.imwrite(D+'arm.jpg',cv2.resize(arm*255,(512,512),interpolation=cv2.INTER_AREA),[1,74]);print('mean BGR',mean)
cv2.imwrite('/tmp/wt.jpg',np.hstack([np.tile(col,(2,2,1))[:1100,:1500],(nn[...,::-1]*127+128)[:1100][:1100] if 0 else cv2.resize((nn[...,::-1]*127+128),(1100,1100))]))
