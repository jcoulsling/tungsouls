import base64,subprocess,sys,json,glob,os
subprocess.run('cat src/pre.js src/eng.js src/post.js > src/all.js',shell=True)
r=subprocess.run('npx esbuild src/game.js --bundle --format=esm --target=es2022 --minify --outfile=game.min.js',shell=True,capture_output=True,text=True);print(r.stderr[-1500:])
if r.returncode:sys.exit(1)
h=open('src/ui.html').read().replace('__FONT__',base64.b64encode(open('/home/claude/ps2/cinzel.woff2','rb').read()).decode())
sn=[os.path.basename(f)[:-4] for f in sorted(glob.glob('snd/*.mp3'))]
subprocess.run('python3 pack2.py',shell=True)
js=open('game.min.js').read().replace('</script','<\\/script')
cfg='<script>window.SNDS=%s</script>'%json.dumps(sn)
open('test.html','w').write(h+cfg+'<script>window.TEST=1;window.TOUCH=/touch/.test(location.search)</script><script type=module src=game.min.js></script></body></html>')
open('Tung_Souls_Game.html','w').write(h+cfg+'<script id=pk type="text/plain">'+base64.b64encode(open('pack.bin.gz','rb').read()).decode()+'</script><script type=module>'+js+'</script></body></html>')
print(os.path.getsize('Tung_Souls_Game.html')/1e6,'MB',len(sn))
