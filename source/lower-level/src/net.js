// Two players. The mother's side runs the rules and sends what happened 20 times a second; the kids' side draws it slightly in the past and sends button presses.
import { KIDS } from './care.js';
const SF = ['x', 'z', 'yaw', 'v', 'w', 'bump', 'dist'], PF = ['x', 'z', 'yaw', 'speed', 'turn', 'stam', 'pushing', 'crouch', 'light', 'act', 'actT', 'face'], MF = ['x', 'z', 'yaw', 'speed', 'mode', 'twitch', 'infect', 'gone', 'hit', 'stun', 'look', 'wait', 'fixR'], BF = ['x', 'z', 'y', 'yaw', 'speed', 'mode'], KF = ['ph', 'div', 'fall', 'front', 'eat'], GF = ['fuse', 'power', 'gate', 'gateOn', 'alarm', 'fobCd', 'dread', 'over', 'who', 'stage', 'doorK', 'glass', 'wob', 'boost', 'swingT', 'fear', 'cry', 'vis', 't', 'kidAt', 'kids'], CF = ['mode', 'sel', 'hold', 'sing'], QF = ['tol', 'cry', 'emo', 'fussCd', 'askCd', 'ring', 'ringOn', 'ringCd', 'point', 'pointT'];
const r3 = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, pick = (o, f) => f.map(k => { const v = o[k]; return v === undefined ? null : Array.isArray(v) ? v.map(r3) : r3(v); }), put = (o, f, a) => { f.forEach((k, i) => { o[k] = a[i]; }); };
export function pack(s, ev) { return { S: pick(s.S, SF), P: pick(s.P, PF), G: pick(s, GF), C: pick(s.C, CF), Q: KIDS.map(k => [...pick(s.C.kid[k], QF), s.C.kid[k].need ? 1 : 0]), k: s.task ? [s.task.k, r3(s.task.t)] : 0, ck: s.C.task ? [s.C.task.k, r3(s.C.task.t), s.C.task.kid] : 0, M: s.beasts ? s.beasts.map(a => pick(a, MF)) : [pick(s.M, MF)], mi: s.beasts ? s.beasts.indexOf(s.M) : 0, B: s.bug ? pick(s.bug, BF) : 0, K: s.ken ? pick(s.ken, KF) : 0, e: ev }; }
// events carry live objects; name them instead
export const packEv = (s, ev) => ev.map(([e, o]) => [e, !o || typeof o !== 'object' ? o ?? null : o === s.bug ? { r: 'b' } : s.beasts?.includes(o) ? { r: s.beasts.indexOf(o) } : o === s.M ? { r: 'm' } : { v: o }]);
const unEv = (s, [e, o]) => [e, o && typeof o === 'object' ? o.r === 'b' ? s.bug : o.r === 'm' ? s.M : o.r !== undefined ? s.beasts[o.r] : o.v : o];
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; }, mix = (o, a, b, k, yi) => { const j = Math.hypot(b[0] - a[0], b[1] - a[1]) > 2.5 ? 1 : k; o.x = a[0] + (b[0] - a[0]) * j; o.z = a[1] + (b[1] - a[1]) * j; o.yaw = a[yi] + wrap(b[yi] - a[yi]) * j; };
export function unpack(s, A, B, k, fresh) {
  put(s.S, SF, B.S); put(s.P, PF, B.P); mix(s.S, A.S, B.S, k, 2); mix(s.P, A.P, B.P, k, 2); put(s, GF, B.G); put(s.C, CF, B.C); KIDS.forEach((n, i) => { put(s.C.kid[n], QF, B.Q[i]); s.C.kid[n].need = B.Q[i][QF.length] ? '?' : null; });
  s.task = B.k ? { k: B.k[0], t: B.k[1] } : null; s.C.task = B.ck ? { k: B.ck[0], t: B.ck[1], kid: B.ck[2] } : null; (s.beasts || [s.M]).forEach((a, i) => { put(a, MF, B.M[i]); mix(a, A.M[i], B.M[i], k, 2); }); if (s.beasts) s.M = B.mi >= 0 ? s.beasts[B.mi] : (s.ghost ||= { x: 0, z: 999, yaw: 0, speed: 0, mode: 'gone', wait: 1e9, twitch: 0 });
  if (B.B) { put(s.bug, BF, B.B); mix(s.bug, A.B, B.B, k, 3); } if (B.K) put(s.ken, KF, B.K); s.near = null; if (fresh) for (const e of fresh) s.ev.push(unEv(s, e));
}
export function connect(url, on) {
  const w = new WebSocket(url), N = { role: null, buf: [], ev: [], acts: [], ready: false, send(m) { if (w.readyState === 1) w.send(JSON.stringify(m)); }, game(m) { if (w.readyState === 1 && w.bufferedAmount < 60000) w.send('!' + JSON.stringify(m)); }, close() { N.dead = true; w.close(); } };
  w.onopen = () => { N.ready = true; on('open'); }; w.onclose = () => { if (!N.dead) on('closed'); }; w.onerror = () => { };
  w.onmessage = e => { const s = e.data; if (s[0] === '!') { const m = JSON.parse(s.slice(1)); if (m.S) { m.at = performance.now(); N.buf.push(m); if (N.buf.length > 12) N.buf.shift(); if (m.e) N.ev.push(...m.e); } else on('game', m); } else { const m = JSON.parse(s); if (m.t === 'start') N.role = m.role; on(m.t, m); } };
  const hb = setInterval(() => { if (w.readyState > 1) clearInterval(hb); else N.send({ t: 'ping' }); }, 20000); return N;
}
