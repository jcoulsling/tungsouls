// Lower Level: online play for two. Loaded before server.js by the start line in package.json. Its address is /lower-ws.
const http = require('http'), { WebSocketServer } = require('ws'), make = http.createServer;
// ---- pairs: no codes, like the other games. You go into a lobby that is waiting for the same game. One picks the mother, one picks the kids. Her browser runs the rules; this passes messages.
const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 }), rooms = new Set(), send = (w, m) => { if (w.readyState === 1 && w.bufferedAmount < 262144) w.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const other = w => w.room && w.room.p.find(q => q !== w), tell = R => { if (R.on) return; const ok = R.p.length === 2 && R.p[0].role && R.p[1].role && R.p[0].role !== R.p[1].role; clearTimeout(R.go); R.go = null; for (const w of R.p) send(w, { t: 'lobby', me: w.role, them: other(w) ? other(w).role : 0, n: R.p.length, go: ok }); if (ok) R.go = setTimeout(() => { if (R.p.length !== 2 || R.on) return; R.on = true; for (const w of R.p) send(w, { t: 'start', role: w.role }); }, 2500); };
function leave(w) { const R = w.room; if (!R) return; w.room = null; R.p = R.p.filter(q => q !== w); clearTimeout(R.go); if (!R.p.length) { rooms.delete(R); return; } if (R.on) { for (const q of R.p) { send(q, { t: 'gone' }); q.room = null; } rooms.delete(R); } else tell(R); }
wss.on('connection', w => {
  w.alive = true; w.tok = 120; w.role = null; w.on('pong', () => { w.alive = true; }); w.on('error', () => { }); w.on('close', () => leave(w));
  w.on('message', (d, bin) => {
    if (bin || (w.tok -= 1) < 0) return; const s = d.toString(), R = w.room; if (s[0] === '!') { if (R && R.on && other(w)) send(other(w), s); return; }
    let m; try { m = JSON.parse(s); } catch { return; } if (!m || typeof m !== 'object') return; const role = m.role === 'mom' || m.role === 'kids' ? m.role : null;
    if (m.t === 'join') { leave(w); w.role = role; const g = m.g === 'animals' ? 'animals' : 'surgeon'; let T = [...rooms].find(q => !q.on && q.g === g && q.p.length < 2 && role && q.p[0].role && q.p[0].role !== role) || [...rooms].find(q => !q.on && q.g === g && q.p.length < 2); if (!T) { T = { g, p: [], on: false }; rooms.add(T); } T.p.push(w); w.room = T; tell(T); }
    else if (m.t === 'role' && R && !R.on) { w.role = role; tell(R); } else if (m.t === 'leave') leave(w);
  });
});
setInterval(() => { for (const w of wss.clients) w.tok = Math.min(120, w.tok + 60); }, 1000).unref(); setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 25000).unref();
http.createServer = function (...a) {
  const s = make.apply(this, a), emit = s.emit;
  s.emit = function (e, q, sock, head) { if (e === 'upgrade' && /^\/lower-ws(?:\?|$)/.test(q.url)) { wss.handleUpgrade(q, sock, head, w => wss.emit('connection', w, q)); return true; } return emit.apply(this, arguments); }; return s;
};
require('module').syncBuiltinESMExports();
