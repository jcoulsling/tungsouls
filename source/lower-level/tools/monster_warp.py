# The body that was put together wrong.   python3 tools/monster_warp.py   (last step: after hair_long.py, on act_monster.glb in place, once per build)
# 1 warps of the mesh in the straight rest pose: the hidden half of her face hangs loose, hump, twisted ribs, a forearm that healed bent, bony joints
# 2 bones re-bound with other lengths left and right (same maths as actors_build.mjs: size baked into the rest mesh, nothing scaled at run time)
import sys,re,numpy as np;sys.path.insert(0,'/home/claude/garage/tools')
from glbio import Glb
F='/home/claude/garage/assets/mdl/act_monster.glb';g=Glb(F);N=g.j['nodes'];W=g.world();nm=[n['name'] for n in N];pos=lambda n:W[nm.index(n)][:3,3];sk=g.j['skins'][0];jn=sk['joints'];V=lambda *a:np.array(a,float)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1));ga=lambda p,c,r:np.exp(-(((p-c)/r)**2).sum(1))
# ---- local size (x along the bone, y, z) on top of what actors_build gives; add = metres in model space, children follow
S={'R_Arm':(1.16,.88,.88),'R_Fore':(1.30,.86,.86),'R_Hand':(1.34,1.16,1.14),'L_Arm':(.94,.90,.90),'L_Fore':(.92,.84,.84),'L_Hand':(1.02,.96,.94),'Neck':(1.,.84,.84),
 'R_Finger0':(1.15,1,1),'R_Finger1':(1.42,.94,.94),'R_Finger2':(1.22,1,1),'R_Finger3':(1.55,.92,.92),'R_Finger4':(1.05,1,1),'L_Finger0':(1.0,.95,.95),'L_Finger1':(1.0,.95,.95),'L_Finger2':(1.35,.90,.90),'L_Finger3':(.86,.95,.95),'L_Finger4':(1.38,.9,.9),
 'L_Calf':(1,.88,.88),'R_Calf':(.76,.86,.86),'R_Thigh':(.97,.94,.94)} # her right leg is 13 cm short, nearly all of it in the shin
OFF={'Head':(1.55,1,1)};ADD={'Neck':(.020,-.012,.016),'Head':(.012,0,.018),'L_Clav':(0,-.026,.022),'L_Arm':(-.014,-.034,.034),'R_Clav':(0,.012,-.006),'R_Arm':(-.012,.022,-.018),'R_Hand':(0,0,0)}
siz=lambda n:np.array(S.get(n) or S.get(re.sub(r'(Finger\d)[12]$',r'\1',n)) or (1,1,1),float)
def head(p,rigid=None):
    q=p.copy();x,y,z=p.T;half=ss(.004,-.030,x)*ss(.030,.075,z)*ss(1.700,1.735,y)*ss(1.925,1.885,y) # her right half, only the front of the face
    fall=.007+.012*ss(1.880,1.835,y)+.010*ss(1.815,1.775,y)                       # the further down, the further it has slid
    if rigid is not None:half=np.full(len(p),half[rigid]) if np.isscalar(rigid) else half
    q[:,1]-=half*fall;q[:,0]-=half*.004*ss(1.80,1.76,y);q[:,2]-=half*.003
    mc=ga(p,V(-.024,1.782,.128),V(.020,.013,.05));lower=ss(1.7835,1.7795,y);q[:,1]-=mc*(.004+.017*lower);q[:,0]-=mc*.006 # the corner of the mouth pulled long and open
    lid=ga(p,V(-.031,1.830,.11),V(.018,.010,.05));q[:,1]-=lid*.007                 # lower lid drags away from the eye
    return q
def body(p):
    q=p.copy();h=ga(p,V(-.055,1.575,-.13),V(.115,.125,.13));q+=h[:,None]*V(-.014,.044,-.085);h=ga(p,V(.05,1.38,-.15),V(.07,.09,.08));q+=h[:,None]*V(.004,0,-.022)
    x,y,z=q.T.copy();tor=ss(.27,.20,np.abs(x))*ss(1.02,1.18,y)*ss(1.62,1.50,y);a=.24*tor;q[:,0]=x*np.cos(a)+z*np.sin(a)-.022*tor*np.sin((y-1.05)*7);q[:,2]=-x*np.sin(a)+z*np.cos(a)
    return q
def field(f,p,n,e=1e-4):
    q=f(p);J=np.stack([(f(p+e*np.eye(3)[k])-q)/e for k in range(3)],2);m=np.linalg.inv(J+1e-6*np.eye(3)).transpose(0,2,1);n=np.einsum('nij,nj->ni',m,n);return q,n/np.linalg.norm(n,axis=1,keepdims=True)
jnm=[nm[j] for j in jn];seen={};prs=g.j['meshes'][0]['primitives'];mats=[m['name'] for m in g.j['materials']]
# ---- 2 new rest places
par={c:i for i,n in enumerate(N) for c in n.get('children',[])};P1={};order=[];st=[jn[0]]
while st:i=st.pop();order.append(i);st+=N[i].get('children',[])
for i in order:
    n=nm[i];p0=W[i][:3,3]
    if i not in par or par[i] not in P1:P1[i]=p0.copy();continue
    j=par[i];Rj=W[j][:3,:3];l=Rj.T@(p0-W[j][:3,3]);l=l*np.array(OFF.get(n) or siz(nm[j]));P1[i]=P1[j]+Rj@l+np.array(ADD.get(n,(0,0,0)))
D=[];DN=[]
for j in jn:
    W1=np.eye(4);W1[:3,:3]=W[j][:3,:3];W1[:3,3]=P1[j];s=siz(nm[j]);D.append(W1@np.diag([*s,1])@np.linalg.inv(W[j]));DN.append(W[j][:3,:3]@np.diag(1/s)@W[j][:3,:3].T)
D=np.array(D);DN=np.array(DN)
done=set()
for p in prs:
    A=p['attributes'];k=A['POSITION']
    if k in done:continue
    done.add(k);P=g.get(k).astype(float);NN=g.get(A['NORMAL'])[:,:3].astype(float);J=g.get(A['JOINTS_0']).astype(int);WT=g.get(A['WEIGHTS_0']).astype(float);WT/=WT.sum(1,keepdims=True);own=np.zeros(len(P),int)
    for q in prs:
        if q['attributes']['POSITION']==k:own[np.unique(g.get(q['indices']))]=1+['d_body','d_head','d_nail','d_long'].index(mats[q['material']])
    wof=lambda rx:sum(WT[:,c]*np.array([bool(re.search(rx,x)) for x in jnm])[J[:,c]] for c in range(4))
    H=own==2;eye=H&(wof('^REye$')>.5)|H&(wof('^[LR]Eye$')>.5)&(P[:,0]<0);m=H&~eye;P[m],NN[m]=field(head,P[m],NN[m])
    if eye.any():P[eye]+=V(-.001,-.0195,-.0035) # the eye went with it
    B=(own==1)|(own==4);P[B],NN[B]=field(body,P[B],NN[B])
    # joints: knees, elbows, wrists; and one forearm with a second bend in it
    for s in'LR':
        kn=pos(s+'_Calf');w=ga(P,kn+V(0,.01,.05),V(.06,.055,.06))*(own==1);P[:,2]+=w*.024;t=ss(.14,.06,np.abs(P[:,1]-kn[1]-.17))*(own==1)*(wof('Thigh')>.5);c=kn+V(0,.17,0);P[:,[0,2]]-=(P-c)[:,[0,2]]*(t*.13)[:,None]
        a,b=pos(s+'_Fore'),pos(s+'_Hand');u=(b-a)/np.linalg.norm(b-a);L=np.linalg.norm(b-a);back=V(0,0,-1)-u*(u@V(0,0,-1));back/=np.linalg.norm(back);arm=(own==1)*(np.abs(P[:,0])>.3);t=(P-a)@u/L;ax=a+u*(t*L)[:,None];r=P-ax;on=arm*ss(-.35,-.2,t)*ss(1.25,1.1,t)
        el=np.exp(-(t/.11)**2);wr=np.exp(-((t-.97)/.06)**2);kk=np.exp(-((t-.50)/.09)**2)*(s=='R');thin=ss(.12,.3,t)*ss(.98,.85,t);P+=on[:,None]*(back*(el*.016)[:,None]+r*(-.20*thin+.20*wr+.42*kk)[:,None])
        if s=='R':bd=np.where(t<.5,ss(0,.5,t)**1.0,ss(1.0,.5,t));side=np.cross(u,back);P+=(on*bd)[:,None]*(back*.052+side*.036)
        else:P+=on[:,None]*(back*(np.exp(-((t-.6)/.2)**2)*.010)[:,None])
    Q=np.einsum('nk,nkij,nj->ni',WT,D[J],np.c_[P,np.ones(len(P))])[:,:3];NN=np.einsum('nk,nkij,nj->ni',WT,DN[J],NN);NN/=np.linalg.norm(NN,axis=1,keepdims=True)
    g.replace(k,Q.astype(np.float32));a=g.j['accessors'][k];a['min']=Q.min(0).tolist();a['max']=Q.max(0).tolist();g.replace(A['NORMAL'],np.hstack([np.round(NN*127).astype(np.int8),np.zeros((len(P),1),np.int8)]))
for i in order[1:]:j=par[i];N[i]['translation']=(W[j][:3,:3].T@(P1[i]-P1[j])).tolist()
IB=[]
for j in jn:m=np.eye(4);m[:3,:3]=W[j][:3,:3];m[:3,3]=P1[j];IB.append(np.linalg.inv(m).T.reshape(16))
g.replace(sk['inverseBindMatrices'],np.array(IB,np.float32));g.save(F)
al=lambda s:np.linalg.norm(P1[nm.index(s+'_Fore')]-P1[nm.index(s+'_Arm')])+np.linalg.norm(P1[nm.index(s+'_Hand')]-P1[nm.index(s+'_Fore')]);print('monster warped: arm L %.3f R %.3f head y %.3f'%(al('L'),al('R'),P1[nm.index('Head')][1]))
