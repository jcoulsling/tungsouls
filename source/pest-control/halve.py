# keeps every second walking pose and splits the lamp's shade off, so the page stays small
import json,base64,array
M=json.load(open('src/models.json'))
for k,m in M.items():
    if m['f']==14:
        a=array.array('H',base64.b64decode(m['p']));n=m['n']*3;o=array.array('H')
        for f in range(0,14,2):o.extend(a[f*n:(f+1)*n])
        m['p']=base64.b64encode(o.tobytes()).decode();m['f']=7
m=M['lamp'];p=array.array('H',base64.b64decode(m['p']));i=array.array('H',base64.b64decode(m['i']));h=m['z'][1]/m['s']*65535;A=array.array('H');B=array.array('H')
for t in range(0,len(i),3):
    T=i[t:t+3];(B if min(p[v*3+1] for v in T)>h*.5 else A).extend(T)
b=dict(m);m['i']=base64.b64encode(A.tobytes()).decode();b['i']=base64.b64encode(B.tobytes()).decode();M['lamp_b']=b;print('lamp',len(A)//3,'shade',len(B)//3)
json.dump(M,open('src/models.json','w'),separators=(',',':'))
