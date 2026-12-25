import json,struct,glob,gzip,os
H={};buf=bytearray()
def add(k,p):
    b=open(p,'rb').read();
    while len(buf)%4:buf.append(0)
    H[k]=[len(buf),len(b)];buf.extend(b)
for f in sorted(glob.glob('pf/*.glb')):add(f,f)
for f in sorted(glob.glob('tx/*.jpg')):add(f,f)
add('tung.bin','raw/tung2.bin');add('planet.bin','raw/planet.bin')
for f in sorted(glob.glob('snd/*.mp3')):add(f,f)
j=json.dumps(H,separators=(',',':')).encode();h=struct.pack('<I',len(j))+j;h+=b' '*(-len(h)%4)
g=gzip.compress(h+bytes(buf),9);open('pack.bin.gz','wb').write(g);print(len(buf)/1e6,len(g)/1e6)
