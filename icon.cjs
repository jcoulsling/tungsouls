// serves the home screen icon; loaded before server.js so rebuilding the game never loses it
const http=require('http'),fs=require('fs'),path=require('path'),make=http.createServer;
const png=fs.readFileSync(path.join(__dirname,'apple-touch-icon.png'));
http.createServer=function(...a){const i=a.findIndex(f=>typeof f=='function'),h=a[i];
  if(h)a[i]=(q,r)=>{if(/^\/(apple-touch-icon[^/]*\.png|favicon\.ico)(\?.*)?$/.test(q.url)){r.writeHead(200,{'content-type':'image/png','cache-control':'max-age=3600'});r.end(png)}else h(q,r)};
  return make.apply(this,a)};
require('module').syncBuiltinESMExports();
