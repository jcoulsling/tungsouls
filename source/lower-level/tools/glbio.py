# tiny GLB reader/writer for the hair tools
import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);bin=b[28+n:];s.v=[bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in s.j['bufferViews']]
    def get(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];st=v.get('byteStride',t.itemsize*c);b=np.frombuffer(s.v[a['bufferView']],np.uint8)
        r=np.lib.stride_tricks.as_strided(b[a.get('byteOffset',0):],(a['count'],t.itemsize*c),(st,1)).copy().view(t).reshape(a['count'],c);return r.astype(np.float32)/127 if a.get('normalized') and t==np.int8 else r.astype(np.float32)/255 if a.get('normalized') else r
    def view(s,b,**k):s.v.append(bytes(b));s.j['bufferViews'].append(dict(buffer=0,byteLength=len(b),**k));return len(s.v)-1
    def put(s,a,typ,norm=False,mm=False):
        a=np.ascontiguousarray(a);k={};x={}
        if norm and typ=='VEC3':a=np.ascontiguousarray(np.hstack([a,np.zeros((len(a),1),a.dtype)]));k['byteStride']=4
        ct=[c for c,t in CT.items() if t==a.dtype.type][0]
        if norm:x['normalized']=True
        if mm:x.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        s.j['accessors'].append(dict(bufferView=s.view(a.tobytes(),**k),componentType=ct,type=typ,count=len(a),**x));return len(s.j['accessors'])-1
    def replace(s,i,a):s.v[s.j['accessors'][i]['bufferView']]=np.ascontiguousarray(a).tobytes()
    def world(s):
        N=s.j['nodes'];M=[None]*len(N)
        def mat(n):
            x,y,z,w=n.get('rotation',[0,0,0,1]);m=np.eye(4);m[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];m[:3,3]=n.get('translation',[0,0,0]);return m
        def go(i,p):
            M[i]=p@mat(N[i]);[go(c,M[i]) for c in N[i].get('children',[])]
        for r in s.j['scenes'][0]['nodes']:go(r,np.eye(4))
        return M
    def prune(s): # drop accessors, images and bytes that nothing points at any more
        j=s.j;ua=set();[ua.update([p['indices'],*p['attributes'].values()]) for m in j['meshes'] for p in m['primitives']];ua.update(k['inverseBindMatrices'] for k in j['skins'])
        um=sorted({p['material'] for m in j['meshes'] for p in m['primitives']});mm={o:n for n,o in enumerate(um)};j['materials']=[j['materials'][i] for i in um];[p.update(material=mm[p['material']]) for m in j['meshes'] for p in m['primitives']]
        tx=[];walk=lambda o:[(tx.append(v) if k.endswith('Texture') else None,walk(v)) for k,v in o.items() if isinstance(v,dict)];[walk(m) for m in j['materials']];ut=sorted({t['index'] for t in tx});tm={o:n for n,o in enumerate(ut)};j['textures']=[j['textures'][i] for i in ut];[t.update(index=n) for t,n in [(t,tm[t['index']]) for t in tx]]
        src=lambda t:t.get('extensions',{}).get('EXT_texture_webp') or t;ui=sorted({src(t)['source'] for t in j['textures']});im={o:n for n,o in enumerate(ui)};j['images']=[j['images'][i] for i in ui];[src(t).update(source=im[src(t)['source']]) for t in j['textures']]
        al=sorted(ua);am={o:n for n,o in enumerate(al)};j['accessors']=[j['accessors'][i] for i in al];[(p.update(indices=am[p['indices']]),p.update(attributes={k:am[v] for k,v in p['attributes'].items()})) for m in j['meshes'] for p in m['primitives']];[k.update(inverseBindMatrices=am[k['inverseBindMatrices']]) for k in j['skins']]
        uv=sorted({a['bufferView'] for a in j['accessors']}|{i['bufferView'] for i in j['images']});vm={o:n for n,o in enumerate(uv)};s.v=[s.v[i] for i in uv];j['bufferViews']=[j['bufferViews'][i] for i in uv];[a.update(bufferView=vm[a['bufferView']]) for a in j['accessors']+j['images']]
    def save(s,f):
        o=0;out=[]
        for v,b in zip(s.j['bufferViews'],s.v):
            v['byteOffset']=o;v['byteLength']=len(b);p=b+b'\0'*(-len(b)%4);out.append(p);o+=len(p)
        s.j['buffers']=[{'byteLength':o}];h=json.dumps(s.j,separators=(',',':')).encode();h+=b' '*(-len(h)%4);b=b''.join(out);open(f,'wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(h)+len(b),len(h),b'JSON')+h+struct.pack('<I4s',len(b),b'BIN\0')+b)
