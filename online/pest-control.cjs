// Online play for Pest Control (games/pest-control), on the address /pest-ws. Loaded before server.js by the start line in package.json,
// and kept out of server.js so that work on the other games never touches it. Both phones run the same match; this only keeps the order of the moves and the clock.
const http = require('http'), { WebSocketServer } = require('ws');
const make = http.createServer, wss = new WebSocketServer({ noServer: true, maxPayload: 2048 }), rooms = new Map(); let open = null;
const say = (w, o) => { if (w && w.readyState === 1) w.send(JSON.stringify(o)); }, all = (R, o) => R.p.forEach(w => say(w, o)), AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ', HOUSE = new Set(['place', 'lift', 'ready', 'take']), PEST = new Set(['buy', 'sell', 'attack', 'drop']);
const code = () => { let c; do c = [...Array(4)].map(() => AB[Math.random() * AB.length | 0]).join(''); while (rooms.has(c)); return c; };
const room = (w, pub) => { leave(w); const R = { c: code(), p: [w], h: Math.random() * 2 | 0, pub, fight: null, again: new Set() }; rooms.set(R.c, R); w.R = R; if (pub) open = R; say(w, { t: 'wait', code: pub ? '' : R.c }); };
const go = R => { R.fight = null; R.again.clear(); R.sums = {}; const seed = Math.random() * 1e9 | 0; R.p.forEach((w, i) => say(w, { t: 'go', seed, side: i === R.h ? 'h' : 'p' })); };
const join = (w, R) => { leave(w); w.R = R; R.p.push(w); if (open === R) open = null; go(R); };
function leave(w) { const R = w.R; if (!R) return; w.R = null; if (open === R) open = null; rooms.delete(R.c); R.fight = null; for (const o of R.p) if (o !== w) { o.R = null; say(o, { t: 'left' }); } }
wss.on('connection', w => { w.live = true; w.n = 0; w.on('pong', () => w.live = true); w.on('close', () => leave(w)); w.on('error', () => { });
  w.on('message', d => { if (++w.n > 60) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return; const R = w.R;
    if (m.t === 'find') { if (open && open !== R && open.p[0].readyState === 1) join(w, open); else room(w, true); } else if (m.t === 'host') room(w, false); else if (m.t === 'join') { const Q = rooms.get(String(m.code)); if (Q && Q !== R && Q.p.length === 1) join(w, Q); else say(w, { t: 'no', why: 'No game with that code.' }); }
    else if (!R || R.p.length < 2) return; else if (m.t === 'a' && Array.isArray(m.a) && m.a.length < 5 && m.a.every(v => typeof v === 'string' ? v.length < 12 : Number.isInteger(v))) { const k = m.a[0], house = R.p[R.h] === w; if (!(house ? HOUSE : PEST).has(k)) return; if (k === 'drop' || k === 'take') { if (R.fight) R.fight.q.push(m.a); } else if (!R.fight) { all(R, { t: 'a', a: m.a }); if (k === 'attack') R.fight = { k: 0, q: [], w: R.w = (R.w || 0) + 1 }; } }
    else if (m.t === 'end') { R.fight = null; const s = R.sums ||= {}, q = m.w + ''; if (s[q] !== undefined && s[q] !== m.h) console.log('phones disagree', R.c, q); s[q] = m.h; } else if (m.t === 'again') { R.again.add(w); if (R.again.size > 1) { R.h = 1 - R.h; go(R); } else R.p.forEach(o => o !== w && say(o, { t: 'again' })); } }); });
let last = Date.now(), owe = 0; setInterval(() => { const t = Date.now(); owe += (t - last) * .06; last = t; const n = Math.min(30, Math.floor(owe)); owe -= n; for (const R of rooms.values()) if (R.fight && n) { const f = R.fight; f.k += n; all(R, { k: f.k, ...(f.q.length ? { A: f.q } : {}) }); f.q = []; } }, 50);
setInterval(() => { for (const w of wss.clients) w.n = 0; }, 1000); setInterval(() => { for (const w of wss.clients) { if (!w.live) { w.terminate(); continue; } w.live = false; w.ping(); } }, 20000);
http.createServer = function (...a) {
  const s = make.apply(this, a), emit = s.emit; s.emit = function (k, q, r, h) { if (k === 'upgrade' && (q.url || '').split('?')[0] === '/pest-ws') { wss.handleUpgrade(q, r, h, w => wss.emit('connection', w, q)); return true; } return emit.apply(this, arguments); }; return s; };
require('module').syncBuiltinESMExports();
