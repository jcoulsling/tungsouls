# Does the hair stay out of what it must not touch? Poses the head (turn, nod) on act_mother.glb and counts hair vertices inside the collar, straps, face; and hair over the eyes.
import json,struct,sys,numpy as np
f=sys.argv[1] if len(sys.argv)>1 else '/home/claude/garage/assets/mdl/act_mother.glb';b=open(f,'rb').read();l=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+l]);bn=b[28+l:]
def v(a):
    A=g['accessors'][a];V=g['bufferViews'][A['bufferView']];t={5126:'f4',5123:'u2',5121:'u1',5120:'i1'}[A['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[A['type']];s=V.get('byteStride') or k*np.dtype(t).itemsize
    return np.ndarray((A['count'],k),'<'+t,bn,V.get('byteOffset',0)+A.get('byteOffset',0),(s,np.dtype(t).itemsize)).astype(float)
S=g['skins'][0];nm=[g['nodes'][j]['name'] for j in S['joints']];ib=v(S['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);pos={n:np.linalg.inv(ib[i])[:3,3] for i,n in enumerate(nm)};HB=[i for i,n in enumerate(nm) if n in('Head','LEye','REye','LEyeBlinkTop','REyeBlinkTop','MJaw')];NK=nm.index('Neck')
pr={g['materials'][p['material']]['name']:p for p in g['meshes'][0]['primitives']}
def rot(y,p):
    c,s=np.cos(y),np.sin(y);Y=np.array([[c,0,s],[0,1,0],[-s,0,c]]);c,s=np.cos(p),np.sin(p);return Y@np.array([[1,0,0],[0,c,-s],[0,s,c]])
def pose(yaw,pit,neck=.4):
    M=np.tile(np.eye(4),(len(nm),1,1));def_=lambda R,o:np.block([[R,(o-R@o)[:,None]],[np.zeros((1,3)),1]]);N=def_(rot(yaw*neck,pit*neck),pos['Neck']);H=N@def_(rot(yaw*(1-neck),pit*(1-neck)),pos['Head']);M[NK]=N
    for i in HB:M[i]=H
    return M
def skin(n,M):
    p=pr[n];a=p['attributes'];P=v(a['POSITION']);J=v(a['JOINTS_0']).astype(int);W=v(a['WEIGHTS_0']);W/=W.sum(1,keepdims=True);h=np.c_[P,np.ones(len(P))];o=np.zeros_like(P)
    for k in range(4):o+=W[:,k:k+1]*np.einsum('nij,nj->ni',M[J[:,k]],h)[:,:3]
    return o,v(p['indices'])[:,0].astype(int)
UV=v(pr['m_hair']['attributes']['TEXCOORD_0'])
for yaw,pit in((0,0),(60,0),(-60,0),(0,25),(0,-25),(45,20),(-45,-20)):
    M=pose(np.radians(yaw),np.radians(pit));h,_=skin('m_hair',M);r=[]
    for n in('m_body','m_strap','m_wire'):
        q,I=skin(n,M);T=q[I].reshape(-1,3,3);T=T[(T[:,:,1].max(1)>1.38)&(np.abs(T[:,:,0]).max(1)<.32)];C=T.mean(1);N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);A=np.linalg.norm(N,axis=1);N/=A[:,None]+1e-12;d=((h[:,None]-C[None])**2).sum(-1) if len(C)*len(h)<4e7 else None
        if d is None:
            s=max(1,len(C)*len(h)//int(4e7)+1);j=np.concatenate([((x[:,None]-C[None])**2).sum(-1).argmin(1) for x in np.array_split(h,s*2)])
        else:j=d.argmin(1)
        e=np.einsum('ni,ni->n',h-C[j],N[j]);near=np.linalg.norm(h-C[j],axis=1)<.03;ins=near&(e<-.002);r.append(f'{n} in {ins.sum()} worst {e[ins].min()*100 if ins.any() else 0:.1f} cm')
    print(yaw,pit,'|',' | '.join(r))
h,_=skin('m_hair',pose(0,0))
for s in('LEye','REye'):
    e=pos[s];m=(np.abs(h[:,0]-e[0])<.016)&(np.abs(h[:,1]-e[1])<.008)&(h[:,2]>e[2]);print(s,'hair verts straight in front',m.sum())
