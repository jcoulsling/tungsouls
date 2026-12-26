// ===== ONLINE. every phone or computer runs its own Tung and says what it did. one of them, the host, also runs the bots and the boss
import * as E from './all.js';import{G,NEED,fxAdd,pop,rainRun}from './act.js';import{W}from './world.js';import{snd}from './core.js';
const{V}=E;
export const NET={ws:null,id:0,st:'off',on:{},pg:0};
const FX9=['ice','gold','slow','stun','burn','vul'],r2=v=>Math.round(v*100)/100;
export const connect=()=>new Promise((ok,no)=>{if(!/^http/.test(location.protocol))return no('Online only works from the web link, not from the saved file.');if(NET.ws&&NET.ws.readyState==1)return ok();const w=NET.ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/ws');const t=setTimeout(()=>{no('The server did not answer. It may be waking up, so try again in a minute.');w.close()},25000);w.onopen=()=>{clearTimeout(t);ok()};w.onerror=()=>{clearTimeout(t);no('Could not reach the server. It may be waking up, so try again in a minute.')};w.onclose=()=>{NET.ws=null;NET.on.closed?.()};w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.t=='hi'){NET.id=m.id;return}if(m.t=='r')return G.net?.got(m);NET.on[m.t]?.(m)}});
export const tell=m=>{if(NET.ws?.readyState==1)NET.ws.send(JSON.stringify(m))};
const by=n=>G.all.find(e=>e.nid===n);
// one of these per match
export const match=(slots,ids,hooks)=>{const me=NET.id;let left=[...ids],tk=0,ts=0;const N={me,slots,hooks,go:0,
 host:()=>Math.min(...left),isHost:()=>me===Math.min(...left),alive:()=>left.length,
 rel:(d,to)=>{const m={t:'r',d};if(to!==undefined)m.to=to;tell(m)},
 act(e,t,x){N.rel({a:t,n:e.nid,x,g:e.tgt&&!e.tgt.dead?e.tgt.nid:-1,p:[r2(e.pos.x),r2(e.pos.y),r2(e.pos.z)],y:r2(e.yaw),c:e.ck})},
 hit(e,d,s,o){const q={};for(const k of['heavy','kb','up','far','tick','sure','col','ps','thorn'])if(o[k]!==undefined)q[k]=o[k];const f=o.from||s.pos;N.rel({h:1,n:e.nid,s:s.nid,d:r2(d),f:[r2(f.x),r2(f.y),r2(f.z)],o:q},e.own)},
 boss(x){N.rel({b:x})},chest(i){N.rel({c:i})},
 join(id){left.includes(id)||left.push(id)},
 gone(id){left=left.filter(q=>q!==id);const h=N.host();for(const e of[...G.all]){if(e.own!==id)continue;if(slots[e.nid]?.p===id&&e.team!==2){if(hooks.coop){e.dead=1;e.quit=1;hooks.left(e)}else if(!e.dead){e.own=me;e.quit=1;e.last=null;e.hp=0;const n=G.net;G.net=null;try{e.die(null)}finally{G.net=n}e.own=h}}else e.own=h}hooks.gone?.(id)},
 step(dt){tk-=dt;if(tk<0){tk=1/12;const l=[];for(const e of G.all)if(e.own===me&&e.tung)l.push([e.nid,r2(e.pos.x),r2(e.pos.y),r2(e.pos.z),r2(e.yaw),Math.round(e.hp),Math.round(e.hpM),(e.block?1:0)+(e.glide?2:0)+(e.rage>0?4:0)+(e.gr?8:0),r2(e.vel?.x||0),r2(e.vel?.z||0),...FX9.map(f=>r2(Math.max(0,e[f]||0)))]);N.rel({e:l})}
  if(G.storm&&N.isHost()){ts-=dt;if(ts<0){ts=.25;const s=G.storm;N.rel({w:[s.x,s.z,s.r,s.tx,s.tz,s.tr,s.ph,s.t,s.sr,s.mv||0,s.sx||0,s.sz||0,s.d||0].map(r2)})}}
  for(const e of G.all){if(e.own===me||!e.tung&&!e.mob)continue;e._s??={};for(const f of FX9){const a=e[f]||0,b=e._s[f]||0;if(a>b+.2){N.rel({f:f,n:e.nid,v:r2(a)},e.own)}e._s[f]=a}
   const q=e.net;if(!q||e.dead)continue;q.x+=q.vx*dt;q.z+=q.vz*dt;const sp=Math.hypot(q.vx,q.vz),d=Math.hypot(q.x-e.pos.x,q.z-e.pos.z);if(e.state=='free'&&!q.b&&sp>.7)e.want=V(q.vx,0,q.vz);const k=d>8?1:Math.min(1,dt*(e.state=='free'?8:5));e.pos.x+=(q.x-e.pos.x)*k;e.pos.z+=(q.z-e.pos.z)*k;if(Math.abs(q.y-e.pos.y)>.4||e.glide)e.pos.y+=(q.y-e.pos.y)*Math.min(1,dt*9);const a=Math.atan2(Math.sin(q.w-e.yaw),Math.cos(q.w-e.yaw));if(e.state=='free'||e.state=='pow')e.yaw+=a*Math.min(1,dt*10);if(e.state=='free')e.block=q.b}},
 got(m){const d=m.d;if(!d||typeof d!='object')return;try{
  if(d.e)for(const a of d.e){const e=by(a[0]);if(!e||e.own===me)continue;e.net={x:a[1],y:a[2],z:a[3],w:a[4],b:a[7]&1,vx:a[8],vz:a[9]};if(a[5]<e.hp-.5){e.lastT=G.t;e.hitF=.12}e.hpM=a[6];if(e.dead&&a[5]>0&&hooks.coop){hooks.back(e)}if(!e.dead)e.hp=a[5];e.glide=a[7]&2?8:0;if(!(a[7]&2)&&e.clip=='leap'&&!e.jmp)e.set('idle',0,.1);e.rage=a[7]&4?Math.max(e.rage||0,.5):0;e._s??={};FX9.forEach((f,i)=>{e[f]=e._s[f]=a[10+i]})}
  else if(d.a){const e=by(d.n);if(!e||e.own===me)return;const g=by(d.g);e.tgt=g||null;if(e.net){e.net.x=d.p[0];e.net.y=d.p[1];e.net.z=d.p[2];e.net.w=d.y}e.yaw=d.y;if(d.a=='di'){if(!e.dead){e.hp=0;const s=by(d.x);e.die(s||null)}return}if(e.dead)return;e.st=e.stM;e.fp=e.fpM;if(d.a!='bh')e.stun=e.ice=e.gold=0;if(d.a=='hu')return e.flinch(d.x);if(d.a!='bh'){e.state='free';e.combo=null;e.fly=0;e.spin=0}if(d.a=='sw'){e.ck=d.c;e.ce=-9;e.fck=d.c;e.swing(d.x)}else if(d.a=='bh'){e.guard(d.x)}else if(d.a=='ju'){e.vy=9.3;e.gr=0;e.jmp=1;e.set('leap',.12,.06)}else if(d.a=='ro')e.roll(V(d.x[0],0,d.x[1]));else if(d.a=='po'){e.fn=d.x[1];e.aim=d.x[2]!=null?{yaw:d.x[2],t:G.t+1}:null;e.power(d.x[0])}else if(d.a=='he'){e.state='heal';e.t=0;e.set('power',0,.1);snd('heal',.6,1,e.pos)}}
  else if(d.h){const e=by(d.n),s=by(d.s);if(!e||e.own!==me||e.dead)return;G.netIn=1;try{hooks.hurt(e,d.d,s,{...d.o,from:V(...d.f)})}finally{G.netIn=0}}
  else if(d.m)hooks.mobs?.(d.m)
  else if(d.o)hooks.ow?.(d.o)
  else if(d.f){const e=by(d.n);if(!e||e.own!==me||e.dead||!FX9.includes(d.f))return;if((d.f=='ice'||d.f=='gold')&&(e.inv>0))return;e[d.f]=Math.max(e[d.f]||0,Math.min(6,d.v));if(d.f!='slow'&&d.f!='burn'&&d.f!='vul')e.cancel?.();if(d.f=='ice')snd('ice',.8,1,e.pos)}
  else if(d.w&&G.storm){const s=G.storm,p=s.ph;['x','z','r','tx','tz','tr','ph','t','sr','mv','sx','sz','d'].forEach((k,i)=>s[k]=d.w[i]);if(s.ph>p){G.msg('THE STORM IS CLOSING IN',2.4);snd('alert',.9,.5)}}
  else if(d.c!==undefined){const i=W.it[d.c];if(i&&!i.off){i.off=1;i.m.visible=false;i.m.w&&(i.m.w.off=1)}}
  else if(d.b)hooks.boss?.(d.b)
 }catch(x){console.error('net',x.stack)}}};return N};
