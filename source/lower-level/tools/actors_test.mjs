// node tools/actors_test.mjs page.html script.js   (script body runs in the page; `save(name)` writes /tmp/w/name.jpg)
import {chromium} from 'playwright';import fs from 'fs';const [f,...js]=process.argv.slice(2);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:640,height:480}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.type()==='error'?'E':'>',m.text().slice(0,700)));
await p.exposeFunction('save_',(n,d)=>fs.writeFileSync('/tmp/w/'+n+'.jpg',Buffer.from(d.split(',')[1],'base64')));
await p.goto('file://'+process.cwd()+'/'+f);await p.waitForFunction('window.ready',null,{timeout:180000});
for(const j of js){const t=Date.now();const r=await p.evaluate(new Function('return (async()=>{const save=n=>save_(n,T.save());'+fs.readFileSync(j,'utf8')+'})()'));if(r!==undefined)console.log(typeof r==='string'?r:JSON.stringify(r));console.log(j,((Date.now()-t)/1e3).toFixed(1)+'s')}
await b.close();
