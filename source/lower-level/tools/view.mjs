// node tools/view.mjs file.html outPrefix WxH "px,py,pz,tx,ty,tz" ...
import {chromium} from 'playwright';const [f,out,wh,...V]=process.argv.slice(2),[w,h]=wh.split('x').map(Number);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/error/i.test(m.type())&&!/useProgram/.test(m.text())&&console.log(m.text().slice(0,500)));
await p.goto('file://'+process.cwd()+'/'+f);await p.waitForFunction('window.ready',null,{timeout:180000});let i=0;
for(const v of V){const a=v.split(',').map(Number);const t=Date.now();await p.evaluate(([w,h,a])=>V.shot(w,h,a.slice(0,3),a.slice(3)),[w,h,a]);await p.screenshot({path:`${out}${i++}.jpg`,type:'jpeg',quality:88});console.log('shot',Date.now()-t)}
await b.close();
