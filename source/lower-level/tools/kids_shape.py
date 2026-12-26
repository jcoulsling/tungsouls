# Toddler proportions for the two Rocketbox children: bigger head, shorter and rounder limbs. Moves every vertex with its own bones, then rebuilds the rest pose.
# Targets: head about a fifth of the height at three years, a quarter at eighteen months; legs 44 and 39 per cent of it.
import json,struct,sys,os,shutil,numpy as np
R='/home/claude/garage/';CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16};MX={'i1':127,'u1':255,'i2':32767,'u2':65535}
SPEC={'girl':dict(head=1.20,leg=.84,arm=.84,thick=1.10,hand=.92,foot=.94,body=1.06,neck=.7),'boy':dict(head=1.24,leg=.84,arm=.83,thick=1.10,hand=.94,foot=.96,body=1.05,neck=.6)}
for who,Q in SPEC.items():
    f=R+f'assets/mdl/act_{who}.glb';src=R+f'raw/act_{who}_orig.glb'
    if not os.path.exists(src):shutil.copy(f,src)
    b=open(src,'rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);bn=bytearray(b[28+n:]);N=g['nodes'];par={c:i for i,k in enumerate(N) for c in k.get('children',[])}
    def view(a):
        A=g['accessors'][a];V=g['bufferViews'][A['bufferView']];t=CT[A['componentType']];c=NC[A['type']];o=V.get('byteOffset',0)+A.get('byteOffset',0);st=V.get('byteStride',0) or np.dtype(t).itemsize*c
        return np.ndarray((A['count'],c),'<'+t,bn,o,(st,np.dtype(t).itemsize)),A,t
    def rot(q):
        x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    def loc(i):
        k=N[i];m=np.eye(4)
        if 'matrix' in k:return np.array(k['matrix']).reshape(4,4).T
        m[:3,:3]=rot(k.get('rotation',[0,0,0,1]))*np.array(k.get('scale',[1,1,1]));m[:3,3]=k.get('translation',[0,0,0]);return m
    W={}
    def world(i):
        if i not in W:W[i]=(world(par[i])@loc(i)) if i in par else loc(i)
        return W[i]
    sk=g['skins'][0];J=sk['joints'];name=lambda i:N[i].get('name','');ids={name(j):j for j in J};pos=lambda i:world(i)[:3,3]
    S={};Pn={}  # linear part and new position of each joint
    nxt={'L_Thigh':'L_Calf','L_Calf':'L_Foot','L_Arm':'L_Fore','L_Fore':'L_Hand'};nxt.update({k.replace('L_','R_'):v.replace('L_','R_') for k,v in list(nxt.items())})
    def lin(i):
        nm=name(i)
        if nm in nxt:
            d=pos(ids[nxt[nm]])-pos(i);d/=np.linalg.norm(d);s=Q['leg' if 'Thigh' in nm or 'Calf' in nm else 'arm'];return Q['thick']*np.eye(3)+(s-Q['thick'])*np.outer(d,d)
        if nm=='Head':return Q['head']*np.eye(3)
        if nm=='Neck':return np.diag([1.02,Q['neck'],1.02])
        if nm.endswith('_Hand'):return Q['hand']*np.eye(3)
        if nm.endswith('_Foot'):return Q['foot']*np.eye(3)
        if nm.endswith('_Clav'):return np.diag([.92,1,1])
        if nm in('Pelvis','Spine','Spine1','Spine2'):return np.diag([Q['body'],1.0,Q['body']+.03])
        p=par.get(i);return S[p] if p in S else np.eye(3)
    order=[];st=[j for j in J if par.get(j) not in J]
    while st:i=st.pop();order.append(i);st+= [c for c in N[i].get('children',[]) if c in J]
    for i in order:
        p=par.get(i);Pn[i]=pos(i) if p not in Pn else Pn[p]+S[p]@(pos(i)-pos(p));S[i]=lin(i)
    pr=[p for m in g['meshes'] for p in m['primitives']];lo=1e9;seen={}
    for p in pr:
        a=p['attributes'];k=a['POSITION']
        if k in seen:continue
        v,A,_=view(k);nn,_,nt=view(a['NORMAL']);jj,_,_=view(a['JOINTS_0']);ww,_,wt=view(a['WEIGHTS_0']);w=ww.astype(float);w/=w.sum(1,keepdims=True);v0=v.astype(float).copy();n0=nn.astype(float)/MX.get(nt,1);o=np.zeros_like(v0);m=np.zeros_like(n0)
        Sa=np.array([S[j] for j in J]);Pa=np.array([Pn[j] for j in J]);Oa=np.array([pos(j) for j in J]);Ia=np.array([np.linalg.inv(S[j]).T for j in J])
        for c in range(4):
            q=jj[:,c];o+=w[:,c:c+1]*(Pa[q]+np.einsum('nij,nj->ni',Sa[q],v0-Oa[q]));m+=w[:,c:c+1]*np.einsum('nij,nj->ni',Ia[q],n0)
        m/=np.linalg.norm(m,axis=1,keepdims=True)+1e-9;seen[k]=(v,A,o,nn,nt,m);lo=min(lo,o[:,1].min()-v0[:,1].min())
    for v,A,o,nn,nt,m in seen.values():
        o[:,1]-=lo;v[:]=o;nn[:]=(m*MX.get(nt,1)).round() if nt in MX else m;A['min']=[float(x) for x in v.min(0)];A['max']=[float(x) for x in v.max(0)]
    ib,_,_=view(sk['inverseBindMatrices']);new={}
    for i in order:
        M=world(i).copy();M[:3,3]=Pn[i]-[0,lo,0];new[i]=M;ib[J.index(i)]=np.linalg.inv(M).T.reshape(16)
    for i in order:
        L=(np.linalg.inv(new[par[i]]) if par.get(i) in new else np.linalg.inv(world(par[i])) if i in par else np.eye(4))@new[i]
        if 'matrix' in N[i]:N[i]['matrix']=[float(x) for x in L.T.reshape(16)]
        else:N[i]['translation']=[float(x) for x in L[:3,3]]
    js=json.dumps(g,separators=(',',':')).encode();js+=b' '*(-len(js)%4);bn=bytes(bn)+b'\0'*(-len(bn)%4);open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(bn))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bn),0x4E4942)+bn)
    top=max(A['max'][1] for _,A,*_ in seen.values());print(who,'height',round(top,3),'hip',round((Pn[ids['L_Thigh']][1]-lo)/top,3),'head',round(top-(Pn[ids['Head']][1]-lo),3))
