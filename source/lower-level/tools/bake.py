#!/usr/bin/env python3
"""MAPN=sfu python3 tools/bake.py [--fast]   (no MAPN: src/map.js into assets/lm)
   Re-bakes assets/lm for whatever src/map.js and src/level.js currently build.
1 builds the page, dumps world triangles + lightmap charts from headless Chrome; 2 traces (Embree) every lamp separately: direct with
soft shadows, then 3 bounces of diffuse gather shared by all lamps; 3 same for the probe grid; 4 denoises, encodes, writes assets/lm."""
import json,os,subprocess,sys,time,numpy as np,cv2
from scipy.ndimage import map_coordinates
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));FAST='--fast' in sys.argv;T0=time.time();MAPN=os.environ.get('MAPN','');OUT='assets/lm'+('_'+MAPN if MAPN else '');log=lambda *a:print('%5.0fs'%(time.time()-T0),*a,flush=True)
if '--nodump' not in sys.argv:
    subprocess.check_call(['node','build.mjs'],env={**os.environ,'ENTRY':'tools/light_view.js','OUT':'lm_dump.html'},stdout=subprocess.DEVNULL)
    subprocess.check_call(['node','tools/light_view.mjs','lm_dump.html?noact&q=0','dump','/tmp/lm_dump.json']);os.remove('lm_dump.html')
D=json.load(open('/tmp/lm_dump.json'));W,H=D['w'],D['h'];tri=np.array(D['tris'],np.float32).reshape(-1,3,3);alb=np.array(D['alb'],np.float32);flag=np.array(D['flag']);tch=np.array(D['ch'],np.int32);C=D['charts'];LA=D['lamps'];NL=len(LA);G=D['grid'];log('triangles',len(tri),'charts',len(C),'atlas',W,H,'lamps',NL)
def scene(mask):
    s=rs.EmbreeScene();TriangleMesh(s,tri[mask]);return s,np.nonzero(mask)[0]
closed,idC=scene(np.ones(len(tri),bool));opened,idO=scene(flag!=1);OPEN={1:(opened,idO),**{k:scene(flag!=k) for k in (2,3) if (flag==k).any()}};rng=np.random.default_rng(4)
def occ(s,o,d,t):
    o=o.astype(np.float32);d=d.astype(np.float32)
    r=np.empty(len(o),bool)
    for i in range(0,len(o),2000000):r[i:i+2000000]=s.run(o[i:i+2000000],d[i:i+2000000],t[i:i+2000000],query='OCCLUDED')!=-1
    return r
def hit(s,ids,o,d):
    o=o.astype(np.float32);d=d.astype(np.float32)
    p=np.empty(len(o),np.int32);t=np.empty(len(o),np.float32)
    for i in range(0,len(o),2000000):
        r=s.run(o[i:i+2000000],d[i:i+2000000],np.full(len(o[i:i+2000000]),1e9,np.float32),query='INTERSECT',output=1);q=r['primID'];p[i:i+2000000]=np.where(q>=0,ids[np.maximum(q,0)],-1);t[i:i+2000000]=r['tfar']
    return p,t
fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9)
v=lambda c,k:np.array(c[k],np.float32)
def points(c,s,t): # s,t in 0..1 atlas space of the chart
    if c['rot']:s,t=t,s
    iu=min(.012/max(c['su'],.03),.3);iv=min(.012/max(c['sv'],.03),.3);s=iu+s*(1-2*iu);t=iv+t*(1-2*iv)
    p=v(c,'o')+(c['u0']+s*c['su'])[...,None]*v(c,'U')+(c['v0']+t*c['sv'])[...,None]*v(c,'W');n=np.broadcast_to(v(c,'N'),p.shape).copy()
    if not c['flat']:
        f=p.reshape(-1,3).copy();f[:,1]=6;pr,tt=hit(rampS,rampI,f,np.tile(np.float32([0,-1,0]),(len(f),1)));f[:,1]=np.where(pr>=0,6-tt,0);p=f.reshape(p.shape);n=np.where((pr>=0)[:,None],fn[np.maximum(pr,0)],[0,1,0]).reshape(p.shape);n*=np.sign(n[...,1:2]+1e-9)
    return (p+n*.006).astype(np.float32),n.astype(np.float32)
if any(not c['flat'] for c in C):rampS,rampI=scene(np.isin(tch,[i for i,c in enumerate(C) if not c['flat']]))
# full-res texels and a third-res gather lattice
P=[];N=[];IX=[];gP=[];gN=[];gS=[];off=0
for c in C:
    j,i=np.mgrid[0:c['h'],0:c['w']];p,n=points(c,i/max(c['w']-1,1),j/max(c['h']-1,1));P.append(p.reshape(-1,3));N.append(n.reshape(-1,3));IX.append(((j+c['y'])*W+i+c['x']).ravel())
    q=4 if FAST else 3;gw=max(3,-(-c['w']//q)+1);gh=max(3,-(-c['h']//q)+1) if c['h']>6 else 2;j,i=np.mgrid[0:gh,0:gw];p,n=points(c,i/(gw-1),j/(gh-1));gP.append(p.reshape(-1,3));gN.append(n.reshape(-1,3));gS.append((off,gw,gh));off+=gw*gh
P=np.concatenate(P);N=np.concatenate(N);IX=np.concatenate(IX);gP=np.concatenate(gP);gN=np.concatenate(gN);log('texels',len(P),'gather points',len(gP))
def basis(n):
    a=np.where(np.abs(n[:,:1])>.7,np.float32([[0,1,0]]),np.float32([[1,0,0]]));t=np.cross(a,n);t/=np.linalg.norm(t,axis=1,keepdims=True);return t,np.cross(n,t)
def lampSamples(l,k,S,m): # k-th stratum, m jitters -> points, emission normal/axis
    a=(k+rng.random(m,np.float32))/S-.5;c=np.float32(l['p']);ax=np.float32(l['ax'])
    if l['kind']=='tube':
        side=np.cross(ax,[0,1,0]).astype(np.float32)*(.055 if k%2 else -.055);return c+a[:,None]*l['len']*ax+side
    up=np.float32([0,1,0]) if l.get('up') else np.cross(np.float32(l['n']),ax).astype(np.float32);up=up/np.linalg.norm(up);return c+a[:,None]*l['len']*ax+((rng.random(m,np.float32)-.5)*l['w'])[:,None]*up
def direct(l,p,n,S,vec=False):
    m=len(p);E=np.zeros(m,np.float32);V=np.zeros((m,3),np.float32);op=1 if l['kind']=='exit' else l.get('open',0);sc=OPEN[op][0] if op in OPEN and not l.get('shut') else closed;I=(D['tubeI']*l['len'] if l['kind']=='tube' else l['I'])/S;ax=np.float32(l['ax'])
    near=((p-np.float32(l['p']))**2).sum(1)<(26**2 if l['kind']!='sign' else 9**2) if NL<30 else ((p-np.float32(l['p']))**2).sum(1)<{'sign':8**2,'vending':12**2}.get(l['kind'],21**2)
    for k in range(S):
        id=np.nonzero(near)[0];q=lampSamples(l,k,S,len(id));d=q-p[id];r2=(d*d).sum(1);r=np.sqrt(r2);d/=r[:,None];co=(d*n[id]).sum(1) if n is not None else np.ones(len(id),np.float32)
        em=np.sqrt(np.maximum(1-(d@ax)**2,0)) if l['kind']=='tube' else np.maximum(-(d@np.float32(l['n'])),0)**(1.8 if l['kind']=='street' else 1)
        e=I*np.maximum(co,0)*em/np.maximum(r2,.02 if n is not None else .02 if NL<30 else .9);g=e>(1e-5 if NL<30 else 6e-5);id,d,r,e=id[g],d[g],r[g],e[g];b=occ(sc,p[id],d.astype(np.float32),(r-.015).astype(np.float32));e=e*~b;E[id]+=e
        if vec:V[id]+=e[:,None]*d
    return (E,V) if vec else E
S=8 if FAST else 24 if NL<30 else 16;LOB=any(l['kind']=='lobby' for l in LA)
def lamp(l,p,n,S,vec=False):
    a=direct(l,p,n,S,vec)
    if not (l['kind']=='exit' and LOB or l.get('open')):return a
    b=direct({**l,'shut':1},p,n,S,vec);return (np.maximum(a[0]-b[0],0),a[1]-b[1]) if vec else np.maximum(a-b,0)
E0=np.zeros((NL,H*W),np.float32)
for i,l in enumerate(LA):E0[i,IX]=lamp(l,P,N,S);
log('direct done')
# probes
gx,gy,gz=np.meshgrid(np.arange(G['nx']),np.arange(G['ny']),np.arange(G['nz']),indexing='ij');pp=np.stack([G['x0']+gx*G['dx'],G['y0']+gy*G['dy'],G['z0']+gz*G['dz']],-1).transpose(2,1,0,3).reshape(-1,3).astype(np.float32);NP=len(pp)
pF=np.zeros((NL,NP),np.float32);pV=np.zeros((NL,NP,3),np.float32)
for i,l in enumerate(LA):pF[i],pV[i]=lamp(l,pp,None,16,True)
def probeAt(p):
    i=np.clip(np.rint((p[:,0]-G['x0'])/G['dx']),0,G['nx']-1).astype(int);j=np.clip(np.rint((p[:,1]-G['y0'])/G['dy']),0,G['ny']-1).astype(int);k=np.clip(np.rint((p[:,2]-G['z0'])/G['dz']),0,G['nz']-1).astype(int);return i+G['nx']*(j+G['ny']*k)
cu0=np.array([c['u0'] for c in C]);cv0=np.array([c['v0'] for c in C]);csu=np.array([max(c['su'],1e-3) for c in C]);csv=np.array([max(c['sv'],1e-3) for c in C]);cU=np.array([c['U'] for c in C]);cW=np.array([c['W'] for c in C]);cx=np.array([c['x'] for c in C]);cy=np.array([c['y'] for c in C]);cw=np.array([c['w'] for c in C]);chh=np.array([c['h'] for c in C]);cr=np.array([c['rot'] for c in C])
def lookup(o,d): # -> source index (texel >=0, probe = -2-i, none=-1), albedo, distance, backface
    p,t=hit(closed,idC,o,d);ok=p>=0;h=o+d*np.minimum(t,1e4)[:,None];c=np.where(ok,tch[np.maximum(p,0)],-1);s=np.full(len(o),-1,np.int32);m=c>=0;k=c[m];a=np.clip(((h[m]*cU[k]).sum(1)-cu0[k])/csu[k],0,1);b=np.clip(((h[m]*cW[k]).sum(1)-cv0[k])/csv[k],0,1);a,b=np.where(cr[k]==1,b,a),np.where(cr[k]==1,a,b)
    s[m]=np.rint(cy[k]+b*(chh[k]-1)).astype(int)*W+np.rint(cx[k]+a*(cw[k]-1)).astype(int);q=ok&(c<0);s[q]=-2-probeAt(h[q]);back=ok&((fn[np.maximum(p,0)]*d).sum(1)>0)&(c>=0);return s,np.where(ok&~back,alb[np.maximum(p,0)],0).astype(np.float32),t,back
R=64 if FAST else 224;M=len(gP);src=np.empty((R,M),np.int32);al=np.empty((R,M),np.float16);aoS=np.zeros(M,np.float32);bk=np.zeros(M,np.float32);t1,t2=basis(gN);u1=rng.random(M,np.float32);u2=rng.random(M,np.float32)
for k in range(R):
    a=(k+.5)/R;r=np.sqrt((a+u1/R)%1);ph=6.2831853*((k*.61803399+u2)%1);d=(t1*(r*np.cos(ph))[:,None]+t2*(r*np.sin(ph))[:,None]+gN*np.sqrt(np.maximum(1-r*r,1e-4))[:,None]).astype(np.float32);src[k],al[k],t,b=lookup(gP,d);aoS+=np.clip(t/1.4,0,1)**.7;bk+=b
ao=aoS/R;K=D.get('dark')
if K:ao[(gP[:,0]>K['x0']-.05)&(gP[:,0]<K['x1']+.05)&(gP[:,2]>K['z0'])&(gP[:,2]<K['z1']+.05)&(gP[:,1]<2.6)]=0
bad=bk/R>.35;log('gather rays',R*M/1e6,'M; buried points %.1f%%'%(bad.mean()*100))
def upsample(g): # lattice -> atlas image
    out=np.zeros(H*W,np.float32);o=0
    for c,(s,gw,gh) in zip(C,gS):
        a=g[s:s+gw*gh].reshape(gh,gw).copy();b=bad[s:s+gw*gh].reshape(gh,gw)
        if b.any() and not b.all():
            for _ in range(4):
                w=cv2.blur((~b).astype(np.float32),(3,3));f=cv2.blur(np.where(b,0,a),(3,3))/np.maximum(w,1e-6);a=np.where(b&(w>0),f,a);b=b&(w<=0)
        if min(gw,gh)>4:a=cv2.GaussianBlur(a,(3,3),.7)
        n=c['w']*c['h'];jj,ii=np.mgrid[0:c['h'],0:c['w']];out[IX[o:o+n]]=map_coordinates(a,[jj*(gh-1)/max(c['h']-1,1),ii*(gw-1)/max(c['w']-1,1)],order=1).ravel();o+=n
    return out
def gather(E,pf):
    e=np.zeros(src.shape[1],np.float32);ext=np.concatenate([E,pf[::-1]*.25,[0]]).astype(np.float32);nT=len(E);n=len(pf)
    for k in range(src.shape[0]):
        s=src[k];ix=np.where(s>=0,s,np.where(s==-1,nT+n,nT+n-1-(-2-s)));e+=ext[ix]*al[k]
    return e/src.shape[0]
EI=np.zeros_like(E0)
for i in range(NL):
    for b in range(2 if FAST else 4 if NL<30 else 3):EI[i]=upsample(gather(E0[i]+EI[i],pF[i]))
log('bounces done')
RP=512 if NL<30 else 256;gsrc,gal=src,al;src=np.empty((RP,NP),np.int32);al=np.empty((RP,NP),np.float16);dirs=np.empty((RP,3),np.float32);nearc=np.zeros(NP)
for k in range(RP):
    z=1-2*(k+.5)/RP;r=np.sqrt(1-z*z);ph=k*2.39996323;dirs[k]=[r*np.cos(ph),z,r*np.sin(ph)];src[k],al[k],t,b=lookup(pp,np.tile(dirs[k:k+1],(NP,1)));nearc+=(t<.22)|b
badp=nearc/RP>.22;Ftot=np.zeros_like(pF);Vt=np.zeros_like(pV);nT=H*W
for i in range(NL):
    ext=np.concatenate([E0[i]+EI[i],pF[i][::-1]*.25,[0]]).astype(np.float32);Ftot[i]=pF[i];Vt[i]=pV[i]
    for k in range(RP):
        s=src[k];e=ext[np.where(s>=0,s,np.where(s==-1,nT+NP,nT+NP-1-(-2-s)))]*al[k]*4/RP;Ftot[i]+=e;Vt[i]+=e[:,None]*dirs[k]
sh=(G['nz'],G['ny'],G['nx']);bad3=badp.reshape(sh)
for i in range(NL):
    A=np.concatenate([Ftot[i][:,None],Vt[i]],1).reshape(*sh,4);b=bad3.copy()
    for _ in range(3):
        w=np.zeros(sh);f=np.zeros_like(A)
        for ax in range(3):
            for s in(-1,1):
                r=np.roll(~b,s,ax);w+=r;f+=np.roll(A*(~b)[...,None],s,ax)
        m=b&(w>0);A[m]=(f[m]/w[m][:,None]);b&=~m
    Ftot[i]=A[...,0].ravel();Vt[i]=A[...,1:].reshape(-1,3)
log('probes done, invalid %.1f%%'%(badp.mean()*100))
# ---- encode
os.makedirs(OUT,exist_ok=True);[os.remove(OUT+'/'+f) for f in os.listdir(OUT)];mask=np.zeros(H*W,bool);mask[IX]=1;mask=mask.reshape(H,W);rngs=[];enc=[]
badT=upsample(np.where(bad,0,1).astype(np.float32)).reshape(H,W)<-1
def fill(a,m,n=6):
    m=m.astype(np.float32)
    for _ in range(n):
        w=cv2.blur(m,(3,3));f=cv2.blur(a*m,(3,3))/np.maximum(w,1e-6);a=np.where(m>0,a,f);m=(w>0).astype(np.float32)
    return a
for i in range(NL):
    a=(E0[i]+EI[i]).reshape(H,W);r=float(np.percentile(a[mask],99.93))*1.02+1e-4;e=np.cbrt(np.clip(a/r,0,1)).astype(np.float32);e=np.where(mask,e,0)
    for c in C:
        if min(c['w'],c['h'])>5:
            q=e[c['y']:c['y']+c['h'],c['x']:c['x']+c['w']];q[:]=cv2.bilateralFilter(q.copy(),5,.05,1.4,borderType=cv2.BORDER_REPLICATE)
    enc.append(np.rint(fill(e,mask)*255).astype(np.uint8));rngs.append(r)
aoI=np.rint(fill(np.where(mask,upsample(ao).reshape(H,W),0),mask)*255).astype(np.uint8)
if not MAPN: # first map keeps its own format
    enc.append(aoI);rngs.append(1.)
    while len(enc)%3:enc.append(np.zeros((H,W),np.uint8));rngs.append(0.)
    for l in range(len(enc)//3):cv2.imwrite(f'{OUT}/l{l}.jpg',np.concatenate(enc[l*3:l*3+3]),[cv2.IMWRITE_JPEG_QUALITY,90])
    pr=[float(np.percentile(f,99.9))*1.05+1e-5 for f in Ftot];b=np.empty((NL,NP,4),np.uint8)
    for i in range(NL):b[i,:,0]=np.rint(np.cbrt(np.clip(Ftot[i]/pr[i],0,1))*255);b[i,:,1:]=np.rint((np.clip(Vt[i]/np.maximum(Ftot[i],1e-7)[:,None],-1,1)+1)*127.5)
    b.tofile(OUT+'/probes.bin');json.dump(dict(sig=D['sig'],soft=D['soft'],w=W,h=H,n=NL,layers=len(enc)//3,range=[round(x,5) for x in rngs],prange=[round(x,5) for x in pr],ao=NL),open(OUT+'/meta.txt','w'))
else: # 7 shared channels + AO: greedy colouring, lamps that overlap least live together
    K=7;q=[(E0[i]+EI[i])[IX][::7] for i in range(NL)];chan=[np.zeros_like(q[0]) for _ in range(K)];who=[[] for _ in range(K)];lost=0
    for i in sorted(range(NL),key=lambda i:-float((q[i]>.01).sum())):
        co=[float(np.minimum(c,q[i]).sum()) for c in chan];k=int(np.argmin(co));lost+=co[k];who[k].append(i);chan[k]=np.maximum(chan[k],q[i])
    log('channels',who,'light dropped by sharing %.2f%%'%(100*lost/sum(float(x.sum()) for x in q)))
    vals=[];idx=[]
    for k in range(K):
        L=np.stack([np.where(mask,(E0[i]+EI[i]).reshape(H,W),0) for i in who[k]]);a=L.argmax(0);n8=np.array(who[k],np.uint8)[a];m=mask.copy();v=np.take_along_axis(np.stack([enc[i] for i in who[k]]),a[None],0)[0]
        for _ in range(4): # carry the owner into the padding too
            d=cv2.dilate(n8*m.astype(np.uint8),np.ones((3,3),np.uint8));g=cv2.dilate(m.astype(np.uint8),np.ones((3,3),np.uint8))>0;n8=np.where(m,n8,d);m=g
        v=np.take_along_axis(np.stack(enc),n8.astype(np.int64)[None],0)[0];vals.append(np.where(m,v,0).astype(np.uint8));idx.append(np.where(m,n8,0).astype(np.uint8))
    vals.append(aoI);idx.append(np.zeros((H,W),np.uint8))
    for f in range(4):cv2.imwrite(f'{OUT}/v{f}.jpg',np.concatenate(vals[f*2:f*2+2]),[cv2.IMWRITE_JPEG_QUALITY,88]);cv2.imwrite(f'{OUT}/i{f}.png',np.concatenate(idx[f*2:f*2+2]),[cv2.IMWRITE_PNG_COMPRESSION,9])
    pr=[];pc=[];blob=b''
    for i in range(NL):
        id=np.nonzero(Ftot[i]>.0025)[0];f=Ftot[i][id];r=float(np.percentile(f,99.5))*1.05+1e-5 if len(id) else 1.;b=np.empty((len(id),4),np.uint8);b[:,0]=np.rint(np.cbrt(np.clip(f/r,0,1))*255);b[:,1:]=np.rint((np.clip(Vt[i][id]/np.maximum(f,1e-7)[:,None],-1,1)+1)*127.5);pr.append(round(r,5));pc.append(len(id));blob+=id.astype(np.uint16).tobytes()+b.tobytes()
    open(OUT+'/probes.bin','wb').write(blob);json.dump(dict(sig=D['sig'],soft=D['soft'],w=W,h=H,n=NL,k=K,range=[round(x,5) for x in rngs],prange=pr,pcount=pc),open(OUT+'/meta.txt','w'))
log('wrote %.2f MB to %s'%(sum(os.path.getsize(OUT+'/'+f) for f in os.listdir(OUT))/1e6,OUT))
