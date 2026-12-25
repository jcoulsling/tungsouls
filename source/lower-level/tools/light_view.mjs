// node tools/light_view.mjs file.html[?q=1] outPrefix WxH "px,py,pz,tx,ty,tz[;json options]" ...   |  ... dump out.json
import {chromium} from 'playwright';import fs from 'fs';const [f,out,wh,...V]=process.argv.slice(2),[w,h]=(wh||'8x8').split('x').map(Number);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:out==='dump'?64:w,height:out==='dump'?64:h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{const t=m.text();if(/error|warn|light/i.test(m.type()+t)&&!/useProgram|GPU stall|swiftshader/i.test(t))console.log(t.slice(0,1500))});
const u='file://'+process.cwd()+'/'+f;await p.goto(u);await p.waitForFunction('window.ready',null,{timeout:240000});
if(out==='dump'){fs.writeFileSync(wh,await p.evaluate(()=>V.dump()));await b.close();process.exit()}
let i=0;await p.addStyleTag({content:'body{margin:0;background:#000}canvas{display:block}'});
for(const v of V){const [c,o]=v.split(/;(.*)/s),a=c.split(',').map(Number),t=Date.now();const r=await p.evaluate(([w,h,a,o])=>V.shot(w,h,a.slice(0,3),a.slice(3),o),[w,h,a,o?JSON.parse(o):{}]);await p.screenshot({path:`${out}${i++}.jpg`,type:'jpeg',quality:90});console.log('shot',Date.now()-t,JSON.stringify(r))}
await b.close();
