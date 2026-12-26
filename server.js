// One small server for all the games. It hands out the pages. For Tung Souls it also puts players into lobbies and passes messages between them.
// The fight itself runs on the players' own devices. The first player in the room also runs the bots and the boss.
import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 3000, WAIT = +(process.env.LOBBY_SECONDS || 45), SEATS = 6;
const MODES = { arena: { max: 8, min: 1 }, boss: { max: 4, min: 1 }, world: { max: 4, min: 1 }, hunt: { max: 4, min: 1 } };
const KINDS = ['gold', 'metal', 'fire', 'ice', 'game', 'tv', 'block', 'brick', 'xmas', 'wood', 'teddy', 'cat', 'magic', 'water'];
const dir = path.dirname(fileURLToPath(import.meta.url)), GAMES = path.join(dir, 'games');

// ---------- the games. Every folder in games/ that has an index.html is one game, served at /<folder>/.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const files = new Map();
function add(url, body, type) {
  const squash = /text|javascript|json|svg|wasm|gltf/.test(type);
  files.set(url, { body, type, gz: squash ? zlib.gzipSync(body, { level: 6 }) : null, tag: '"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 20) + '"' });
}
function walk(folder, url) {
  for (const e of fs.readdirSync(folder, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const f = path.join(folder, e.name);
    if (e.isDirectory()) walk(f, url + e.name + '/');
    else if (e.isFile()) add(url + e.name, fs.readFileSync(f), TYPES[path.extname(e.name).toLowerCase()] || 'application/octet-stream');
  }
}
const games = [];
for (const e of fs.readdirSync(GAMES, { withFileTypes: true })) {
  const folder = path.join(GAMES, e.name);
  if (!e.isDirectory() || !fs.existsSync(path.join(folder, 'index.html'))) continue;
  walk(folder, '/' + e.name + '/');
  let info = {}; try { info = JSON.parse(fs.readFileSync(path.join(folder, 'game.json'), 'utf8')); } catch (err) { if (err.code !== 'ENOENT') console.warn(e.name + '/game.json: ' + err.message); }
  games.push({ slug: e.name, title: info.title || e.name.replace(/-/g, ' '), blurb: info.blurb || '', order: info.order ?? 100, icon: files.has('/' + e.name + '/icon.png') });
}
games.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

// ---------- the front page lists them
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hub = `<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name=apple-mobile-web-app-capable content=yes><title>Our Games</title><link rel=apple-touch-icon href="/apple-touch-icon.png"><style>
body{margin:0;min-height:100vh;background:#14121c;color:#f4ecd8;font:17px/1.35 system-ui,sans-serif;padding:max(24px,env(safe-area-inset-top)) 16px 32px;box-sizing:border-box}
h1{text-align:center;margin:8px 0 24px}main{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));max-width:900px;margin:auto}
a{display:flex;flex-direction:column;align-items:center;gap:10px;padding:22px;border-radius:22px;background:#242035;border:2px solid #3d375a;color:inherit;text-decoration:none;text-align:center}
a:active{transform:scale(.97)}img,i{width:112px;height:112px;border-radius:24px}i{display:grid;place-items:center;background:#e8913a;color:#14121c;font:700 56px system-ui}b{font-size:22px;text-transform:capitalize}span{opacity:.75}
</style></head><body><h1>Our Games</h1><main>${games.map(g => `<a href="/${g.slug}/">${g.icon ? `<img src="/${g.slug}/icon.png" alt="">` : `<i>${esc(g.title[0].toUpperCase())}</i>`}<b>${esc(g.title)}</b><span>${esc(g.blurb)}</span></a>`).join('')}</main></body></html>`;
add('/', Buffer.from(hub), TYPES['.html']);
const icon = fs.readFileSync(path.join(dir, 'apple-touch-icon.png'));

const server = http.createServer((q, r) => {
  let url = (q.url || '/').split('?')[0];
  try { url = decodeURIComponent(url); } catch { }
  if (url === '/health') { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ ok: true, games: games.length, players: wss.clients.size, rooms: rooms.size })); return; }
  if (/^\/(apple-touch-icon[^/]*\.png|favicon\.ico)$/.test(url)) { r.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'max-age=3600' }); r.end(icon); return; }
  if (url === '/index.html') url = '/';
  if (games.some(g => url === '/' + g.slug)) { r.writeHead(301, { location: url + '/' }); r.end(); return; }
  const f = files.get(url.endsWith('/') && url !== '/' ? url + 'index.html' : url);
  if (!f) { r.writeHead(404); r.end('Not found'); return; }
  if (q.headers['if-none-match'] === f.tag) { r.writeHead(304, { etag: f.tag }); r.end(); return; }
  const zip = f.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), body = zip ? f.gz : f.body;
  r.writeHead(200, { 'content-type': f.type, 'content-length': body.length, 'cache-control': 'no-cache', etag: f.tag, ...(zip ? { 'content-encoding': 'gzip' } : {}) }); r.end(q.method === 'HEAD' ? undefined : body);
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 }), rooms = new Set(); let ids = 1;
const send = (w, m) => { if (w.readyState === 1 && w.bufferedAmount < 400000) w.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const all = (R, m, but) => { const s = JSON.stringify(m); for (const p of R.p) if (p !== but) send(p, s); };

// ---------- lobbies: no codes. You go into one that is waiting for the same game, or you open a new one.
const need = R => Math.floor(R.p.length / 2) + 1;
function tellAll(R) {
  if (R.state !== 'wait') return; const v = R.p.filter(p => p.vote).length;
  if (!R.go && v >= need(R)) { R.go = true; R.left = Math.min(R.left, 3); }
  if (R.go && v < need(R)) { R.go = false; R.left = WAIT; }
  for (const p of R.p) send(p, { t: 'lobby', mode: R.mode, you: p.id, p: R.p.map(q => [q.id, q.k, q.vote ? 1 : 0]), left: R.p.length > 1 || R.go ? Math.ceil(R.left) : 0, go: R.go, need: need(R), max: MODES[R.mode].max });
}
function join(w, m) {
  leave(w); w.k = KINDS.includes(m.k) ? m.k : 'wood'; const mode = MODES[m.mode] ? m.mode : 'arena';
  const b = mode === 'hunt' ? (KINDS.includes(m.b) || m.b === 'all' ? m.b : 'water') : '';
  // an open world already being played takes you in: after a dropped connection, or a friend arriving late
  if (mode === 'world') { const P = [...rooms].find(R => R.state === 'play' && R.mode === 'world' && R.p.length < MODES.world.max); if (P) return late(P, w); }
  let R = [...rooms].find(R => R.state === 'wait' && R.mode === mode && R.b === b && R.p.length < MODES[mode].max);
  if (!R) { R = { mode, b, p: [], state: 'wait', left: WAIT, go: false }; rooms.add(R); }
  R.p.push(w); w.room = R; w.loading = false; w.vote = false; w.ready = false; if (R.p.length === 2) R.left = WAIT; if (R.p.length === MODES[mode].max) R.left = Math.min(R.left, 5); tellAll(R);
}
function late(R, w) {
  let i = R.slots.findIndex(s => s.p === null); if (i < 0) i = R.slots.length; R.slots[i] = { k: w.k, p: w.id };
  R.p.push(w); w.room = R; w.slot = i; w.loading = true; w.missed = []; w.seen = Date.now();
  send(w, { t: 'start', mode: R.mode, b: R.b, slots: R.slots, ids: R.p.map(p => p.id) });
}
// their game has loaded: show them to the others, and have the most awake one say where to stand
function arrive(R, w) {
  w.loading = false; w.seen = Date.now(); send(w, { t: 'go' }); for (const id of w.missed) send(w, { t: 'gone', id });
  R.p.filter(p => p !== w && !p.loading).sort((a, b) => b.seen - a.seen).forEach((p, n) => send(p, { t: 'add', i: w.slot, slot: R.slots[w.slot], greet: n === 0 }));
}
function leave(w) {
  const R = w.room; if (!R) return; w.room = null; R.p = R.p.filter(p => p !== w); if (!R.p.length) { rooms.delete(R); return; }
  if (R.state === 'wait') { if (R.p.length < 2 && !R.go) R.left = WAIT; tellAll(R); return; }
  for (const s of R.slots || []) if (s.p === w.id) s.p = null;
  for (const p of R.p) if (p.loading) p.missed.push(w.id);
  all(R, { t: 'gone', id: w.id }); if (R.state === 'load') ready(R);
}
function start(R) {
  R.state = 'load'; R.wait = 40; const slots = R.p.map(p => ({ k: p.k, p: p.id })); for (const p of R.p) { p.ready = false; p.seen = Date.now(); }
  if (R.mode === 'arena') { const spare = KINDS.filter(k => !slots.some(s => s.k === k)); while (slots.length < SEATS && spare.length) slots.push({ k: spare.splice(crypto.randomInt(0, spare.length), 1)[0], p: -1 }); }
  R.slots = slots; all(R, { t: 'start', mode: R.mode, b: R.b, slots, ids: R.p.map(p => p.id) });
}
function ready(R) { if (R.state !== 'load' || (!R.p.every(p => p.ready) && R.wait > 0)) return; for (const p of [...R.p]) if (!p.ready) { send(p, { t: 'late' }); leave(p); } R.state = 'play'; for (const p of R.p) p.seen = Date.now(); all(R, { t: 'go' }); }

wss.on('connection', w => {
  w.id = ids++; w.alive = true; w.tok = 160; w.on('pong', () => { w.alive = true; }); w.on('error', () => { }); w.on('close', () => leave(w)); send(w, { t: 'hi', id: w.id });
  w.on('message', (data, bin) => {
    if (bin || (w.tok -= 1) < 0) return; let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== 'object') return; const R = w.room;
    if (m.t === 'join') join(w, m); else if (m.t === 'leave') leave(w); else if (!R) return;
    else if (m.t === 'vote' && R.state === 'wait') { w.vote = !!m.on; tellAll(R); }
    else if (m.t === 'pick' && R.state === 'wait') { if (KINDS.includes(m.k)) { w.k = m.k; tellAll(R); } }
    else if (m.t === 'ready') { w.ready = true; if (R.state === 'play' && w.loading) arrive(R, w); else ready(R); }
    else if (m.t === 'r' && R.state === 'play' && m.d && typeof m.d === 'object') { w.seen = Date.now(); const s = JSON.stringify({ t: 'r', f: w.id, d: m.d }); if (Number.isInteger(m.to)) { const p = R.p.find(p => p.id === m.to); if (p && p !== w && !p.loading) send(p, s); } else for (const p of R.p) if (p !== w && !p.loading) send(p, s); }
  });
});
let last = performance.now(); setInterval(() => {
  const now = performance.now(), dt = Math.min(.5, (now - last) / 1000); last = now; for (const w of wss.clients) w.tok = Math.min(160, w.tok + dt * 110);
  for (const R of [...rooms]) {
    if (R.state === 'wait') { if (R.p.length > 1 || R.go) { const a = Math.ceil(R.left); R.left -= dt; if (R.left <= 0) start(R); else if (Math.ceil(R.left) !== a) tellAll(R); } }
    else if (R.state === 'load') { R.wait -= dt; if (R.wait <= 0) ready(R); }
    // somebody put their phone away
    else for (const p of [...R.p]) if (Date.now() - p.seen > (p.loading ? 60000 : 12000)) { send(p, { t: 'late' }); leave(p); }
  }
}, 100);
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 25000);
server.listen(PORT, '0.0.0.0', () => console.log(games.length + ' game(s) up on port ' + PORT));
