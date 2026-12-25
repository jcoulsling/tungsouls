// Two small people with needs. Rules: notes/kids-rules.md. Works alone (they act for themselves) or with a second player (kidIn).
const cl = (v, a, b) => v < a ? a : v > b ? b : v, H = Math.hypot, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; }, yawTo = (dx, dz) => Math.atan2(-dx, -dz), F = y => [-Math.sin(y), -Math.cos(y)];
export const KIDS = ['older', 'younger'], FRONT = .95;
export const EMO = { want: '😋', up: '🤗', fuss: '😢', cry: '😭', scared: '😨', no: '😖', nah: '😐', yes: '😊', sing: '🎵' };
const SOLO = { k: .7, wrong: 8, gap: [60, 90] }, DUO = { k: 1, wrong: 12, gap: [45, 70] };
export function careReset(s, cp) {
  const old = s.C; s.C = { duo: !!s.duo, kid: {}, mode: null, sel: 'younger', task: null, hold: null, sing: 0, still: 0, back: 0, next: cp?.careNext ?? 40 + s.rnd() * 20, singN: 0 };
  for (const k of KIDS) s.C.kid[k] = { tol: cp ? Math.min(45, old?.kid[k].tol ?? 15) : 15, need: null, needT: 0, cry: false, sobT: 0, burn: 0, emo: null, emoT: 0, say: 3 + s.rnd() * 4, fussCd: 0, fussAt: -99, askCd: 0, held: 0, ring: 0, ringOn: 0, ringCd: 0, refuse: 0, point: null, pointT: 0 };
}
export const seat = (s, k) => { const S = s.S, f = F(S.yaw), v = k === 'younger' ? .21 : -.21; return [S.x - f[1] * v, S.z + f[0] * v]; };
export const front = s => { const f = F(s.S.yaw); return [s.S.x + f[0] * FRONT, s.S.z + f[1] * FRONT]; };
const show = (s, k, e, t = 2) => { const q = s.C.kid[k]; q.emo = e; q.emoT = t; }, at = (s, k) => s.C.hold === k ? [s.P.x, s.P.z] : seat(s, k), quiet = s => s.stage && s.stage !== 'door';
// ---- what a child can do. a: want | up | fuss | hold | point
export function kidIn(s, k, a, v) {
  const C = s.C, q = C.kid[k]; if (!q || s.over || q.cry && a !== 'point') return false; const [x, z] = at(s, k);
  if (a === 'want' || a === 'up') { if (q.askCd > 0) return false; q.askCd = 2.6; show(s, k, a, 2.6); s.emit('kid', { a, k, x, z }); s.noise(x, z, 3, 'ask'); return true; }
  if (a === 'fuss') { if (q.fussCd > 0 || q.tol < 30) return false; q.tol = Math.max(5, q.tol - (s.t - q.fussAt < 20 ? 15 : 25)); q.fussAt = s.t; q.fussCd = 10; show(s, k, 'fuss', 2.4); s.emit('kid', { a, k, x, z }); s.M.wait = Math.min(s.M.wait, s.M.wait > 20 ? s.M.wait : 0); s.noise(x, z, 9, 'fuss'); return true; }
  if (a === 'hold') { if (!q.ringOn) { if (q.ringCd > 0) return false; q.ringOn = 1; q.ring = 0; return true; } const good = Math.abs(q.ring - .78) < .1; q.ringOn = 0; q.ringCd = s.stage === 'up' ? 0 : 4; q.tol = cl(q.tol + (good ? -8 : 5), 0, 100); s.emit('ring', { k, good }); return good; }
  if (a === 'point') { q.point = v; q.pointT = 2.2; return true; }
}
// ---- what the mother can do at the front of the stroller. a: open | feed | drink | pick | put | close
export function careDo(s, a) {
  const C = s.C, P = s.P; if (s.over || C.task || s.task) return; const go = (k, d, fn) => { C.task = { k, d, t: 0, kid: C.sel, fn }; s.emit('care', k); };
  if (a === 'open') { if (P.pushing || C.mode) return; if (C.hold) C.sel = C.hold; else { let b = null; for (const k of KIDS) if (C.kid[k].cry || C.kid[k].need || !b && C.kid[k].emo) b = b && C.kid[b].cry ? b : k; if (b) C.sel = b; } C.mode = 'open'; C.back = 0; P.crouch = false; go('open', .8, () => { }); return; }
  if (a === 'put' && C.hold && !P.pushing) { const k = C.hold; C.sel = k; go('put', .8, () => { C.hold = null; s.kids[k].at = 'seat'; const q = C.kid[k]; if (s.M.mode === 'chase') q.tol = Math.min(99, q.tol + 6); }); return; }
  if (!C.mode) return; if (a === 'close') { C.mode = null; return; }
  const k = C.sel, q = C.kid[k]; if (a === 'pick') { if (C.hold) return careDo(s, 'put'); go('pick', .9, () => { C.hold = k; s.kids[k].at = 'hip'; C.mode = null; C.still = 0; }); return; }
  if ((a === 'feed' || a === 'drink') && C.hold !== k) go(a, 1.5, () => { const want = a === 'feed' ? 'food' : 'drink', [x, z] = seat(s, k); if (q.refuse > 0) { show(s, k, 'no', 1.6); s.emit('kid', { a: 'no', k, x, z }); return; } if (q.need === want) { q.need = null; q.tol = Math.max(0, q.tol - 40); if (q.tol < 60) q.cry = false; show(s, k, 'yes', 2.4); s.emit('kid', { a: 'yes', k, x, z }); C.next = C.duo ? 45 + s.rnd() * 25 : 60 + s.rnd() * 30; } else { q.tol = Math.min(100, q.tol + (q.need ? (C.duo ? DUO : SOLO).wrong : 5)); if (q.need) q.refuse = 4; const e = q.need ? 'no' : 'nah'; show(s, k, e, 2.4); s.emit('kid', { a: e, k, x, z }); s.noise(x, z, 5, 'ask'); } });
}
export function careStep(s, dt, I) { // true while she is busy with them and cannot walk
  const C = s.C, P = s.P, S = s.S, R = C.duo ? DUO : SOLO, M = s.M, awake = M.wait <= 0 && M.z < 900; let busy = false; void R; C.singN -= dt;
  if (C.task) { const t = C.task; t.t = Math.min(1, t.t + dt / t.d); busy = true; P.act = t.k; if (t.t >= 1) { C.task = null; P.act = null; t.fn(); } }
  if (C.mode) { busy = true; const [x, z] = front(s), k = Math.min(1, dt * 7); P.x += (x - P.x) * k; P.z += (z - P.z) * k; const c = s.fix(P.x, P.z, .2); P.x += c[0]; P.z += c[1]; P.yaw += wrap(yawTo(S.x - P.x, S.z - P.z) - P.yaw) * k; P.vx = P.vz = 0; P.speed = 0; if (!C.hold && Math.abs(I.x || 0) > .4) C.sel = I.x < 0 ? 'younger' : 'older'; C.back = (I.y || 0) < -.5 ? C.back + dt : 0; if (!C.task && (C.back > .28 || I.run)) { C.mode = null; } }
  if (C.hold && !busy && !quiet(s)) { P.crouch = false; C.still = Math.abs(P.speed) < .12 && !P.act && Math.abs(I.x || 0) + Math.abs(I.y || 0) < .15 ? C.still + dt : 0; C.sing = cl(C.sing + dt * (C.still > .5 ? 1.4 : -4), 0, 1); if (C.sing > .5 && C.singN < 0) { C.singN = 1.2; s.noise(P.x, P.z, 4, 'sing'); } } else C.sing = Math.max(0, C.sing - dt * 4); if (C.sing > .1) P.act = 'sing'; else if (P.act === 'sing') P.act = null;
  meters(s, dt); return busy;
}
export function careBang(s) { const C = s.C; for (const k of KIDS) { const q = C.kid[k]; if (s.kids[k].at !== 'top') { q.tol = Math.min(100, q.tol + 2); continue; } if (!q.ringOn) q.tol = Math.min(100, q.tol + (C.duo ? 15 : 5)); } }
export function meters(s, dt) {
  const C = s.C, P = s.P, S = s.S, R = C.duo ? DUO : SOLO, M = s.M, awake = M.wait <= 0 && M.z < 900;
  for (const k of KIDS) { const q = C.kid[k], [x, z] = at(s, k), dm = awake ? H(M.x - x, M.z - z) : 99, apart = C.hold === k ? 0 : H(P.x - S.x, P.z - S.z); q.emoT -= dt; if (q.emoT <= 0 && !q.cry) q.emo = null; for (const n of ['askCd', 'fussCd', 'ringCd', 'refuse']) q[n] = Math.max(0, q[n] - dt); q.pointT = Math.max(0, q.pointT - dt); if (!q.pointT) q.point = null; if (q.ringOn) { q.ring += dt / 2.5; if (q.ring > 1.05) { q.ringOn = 0; q.ringCd = 4; q.tol = Math.min(100, q.tol + 5); s.emit('ring', { k, good: false }); } }
    let up = .5 + Math.max(0, 1 - dm / 13) * 4; if (M.mode === 'chase' && awake) up += 2; if (apart > 3) up += 2.5; if (q.need) { q.needT += dt; if (q.needT > 20) up += 2; } if (C.mode && !C.task) up *= .5; up *= R.k; if (quiet(s)) up *= .6; if (C.hold === k) up = C.sing > .4 ? Math.min(up, 3) - 15 * C.sing : Math.min(up, 4) - 6; else if (C.sing > .4) up -= 3; if (C.hold === k && s.carryRun) up = 3; if (q.ringOn) up = Math.min(up, 0); if (q.cry) up = C.hold === k ? up - 5 : -8;
    const low = q.need && up < 0 && !q.cry ? Math.min(50, q.tol) : 0; q.tol = cl(q.tol + up * dt, low, 100);
    if (!q.cry && q.tol >= 100) { q.cry = true; q.sobT = 0; q.burn = 0; } if (q.cry) { q.burn += dt; q.emo = 'cry'; q.emoT = .3; q.sobT -= dt; if (q.sobT <= 0) { q.sobT = 2.6; s.emit('kid', { a: 'cry', k, x, z }); M.wait = Math.min(M.wait, 0); s.noise(x, z, 19, 'cry'); if (quiet(s) && s.glass < 1) { s.glass = Math.min(.95, s.glass + .04); C.hurry = Math.min(5, (C.hurry || 0) + 1); } } if (q.tol <= 45) q.cry = false; }
    if (!C.duo && !q.cry) { q.say -= dt; if (q.say <= 0) { q.say = 5.5 + s.rnd() * 3; if (q.need) kidIn(s, k, 'want'); else if (q.tol > 74 && (dm > 12 || s.rnd() < .3) && !C.hold) kidIn(s, k, 'fuss'); else if (q.tol > 52 && C.hold !== k) { if (dm < 11 && s.rnd() < .6) { show(s, k, 'scared', 2.4); s.emit('kid', { a: 'scared', k, x, z }); } else kidIn(s, k, 'up'); } } }
  }
  s.fear = Math.max(C.kid.older.tol, C.kid.younger.tol) / 100; s.cry = C.kid.older.cry || C.kid.younger.cry;
  // the next need, only when it can be answered
  if (!quiet(s) && !KIDS.some(k => C.kid[k].need)) { C.next -= dt; if (C.next <= 0) { if (M.mode === 'chase' && awake || !P.pushing && H(P.x - S.x, P.z - S.z) > 3 || s.gateOn) C.next = 4; else { const k = C.hold ? (C.hold === 'older' ? 'younger' : 'older') : KIDS[s.rnd() * 2 | 0], q = C.kid[k]; q.need = s.rnd() < .5 ? 'food' : 'drink'; q.needT = 0; q.say = .1; s.emit('need', k); } } }
}
export function careLock(s) { const C = s.C; C.hold = C.mode = C.task = null; C.sing = 0; C.hurry = 0; for (const k of KIDS) { C.kid[k].need = null; C.kid[k].tol = Math.min(C.kid[k].tol, 60); C.kid[k].cry = false; } }
