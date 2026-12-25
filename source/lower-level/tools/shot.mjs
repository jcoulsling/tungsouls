// node tools/shot.mjs file out WxH '<json set>' ... ; {"js":"..."} runs script; "touch":1 for phone layout
import {chromium} from 'playwright';const [f,out,wh,...V]=process.argv.slice(2),[w,h]=wh.split('x').map(Number),T=process.env.TOUCH;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:w,height:h},hasTouch:!!T,isMobile:!!T}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.stack));p.on('console',m=>/error/i.test(m.type())&&!/useProgram/.test(m.text())&&console.log(m.text().slice(0,700)));
await p.goto('file://'+process.cwd()+'/'+f+'?shot&q='+(process.env.Q||2));await p.waitForFunction('G.ready||G.error',null,{timeout:240000});let i=0;
for(const v of V){const a=JSON.parse(v),t=Date.now();await p.evaluate(a=>{if(a.js)(0,eval)(a.js);if(a.set)G.set(a.set);const n=a.n??12;for(let k=0;k<n;k++)G.step(1/30);G.draw()},a);await p.waitForTimeout(a.wait||60);await p.screenshot({path:`${out}${i++}.jpg`,type:'jpeg',quality:88});console.log('shot',Date.now()-t)}
await b.close();
