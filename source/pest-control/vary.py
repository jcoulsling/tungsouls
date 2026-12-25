# two more takes of every attack and effect sound: other pitch, length and tone, with a quiet layer of a sister sound underneath where there is one
import subprocess,glob,os,sys
P='/tmp/sfx/package';idx={os.path.basename(f)[:-4]:f for f in glob.glob(P+'/**/*.wav',recursive=True)}
SIS={'soft':'medium','light':'heavy','medium':'soft','firm':'soft','short':'medium','small':'medium','large':'medium','fast':'medium'}
NEW=['click-clip-medium','impact-light-soft','foley-wood-touch','data-tick']
for n in NEW:
    if n in idx: subprocess.run(['ffmpeg','-v','error','-y','-i',idx[n],'-ac','1','-b:a','48k',f'sfx/{n}.mp3'],check=True)
for f in sorted(glob.glob('sfx/*.mp3')):
    n=os.path.basename(f)[:-4]
    if '~' in n or n.startswith(('notification','celebration')) or n not in idx: continue
    sis=next((idx[c] for a,b in SIS.items() for c in [n.replace(a,b,1)] if c!=n and c in idx),None)
    for i,(p,eq,vol) in enumerate([(.9,'lowpass=f=6500,equalizer=f=350:t=q:w=1:g=3',-9),(1.11,'highpass=f=140,equalizer=f=2800:t=q:w=1:g=4',-13)]):
        flt=f'[0:a]aresample=44100,asetrate={int(44100*p)},aresample=44100,{eq},apad=pad_dur=0.03[a]';args=['-i',idx[n]]
        if sis: args+=['-i',sis];flt+=f';[1:a]aresample=44100,asetrate={int(44100*(2-p))},aresample=44100,volume={vol}dB[b];[a][b]amix=inputs=2:duration=first:normalize=0[o]'
        else: flt=flt.replace(',apad=pad_dur=0.03[a]','[o]').replace('[0:o]','[0:a]')
        subprocess.run(['ffmpeg','-v','error','-y',*args,'-filter_complex',flt,'-map','[o]','-ac','1','-b:a','48k',f'sfx/{n}~{i+2}.mp3'],check=True)
print(len(glob.glob('sfx/*~*.mp3')),'extra takes')
