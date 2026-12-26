// Mother, twin stroller with two toddlers, and the surgeon. Animation notes: notes/animation.md
// Every frame: speed-matched phase-synced mocap blend -> procedural layers in model space -> foot planting + limb IK.
// Call order each frame: stroller.update, then mother.update (her hands read the grips), then monster.update.
import { hairShader, isHair } from './hair.js';
import * as THREE from 'three';
import { buf, glb, has } from './assets.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
const spring = (o, to, w, z, dt) => { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { o.v += ((to - o.x) * w * w - 2 * z * w * o.v) * h; o.x += o.v * h; } return o.x; };
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), m0 = new THREE.Matrix4();
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();

/* ---------------- clip bank ---------------- */
let BANK; function bank() {
  if (BANK) return BANK; const b = buf('mdl/act_clips.bin'), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), a = new Int16Array(b, 4 + n);
  const c = {}; for (const x of h.clips) c[x.n] = { ...x, a, S: h.bones.length * 4 + 3 }; return BANK = { bones: h.bones, c, S: h.bones.length * 4 + 3 };
}
class Pose { // weighted sum of clip frames
  constructor() { this.n = bank().S; this.a = new Float32Array(this.n); this.w = 0; }
  clear() { this.a.fill(0); this.w = 0; }
  add(c, t, w) {
    if (w < 1e-4) return; const N = c.f - 1; let f = t * c.fps; f = c.loop ? ((f % N) + N) % N : clamp(f, 0, N - 1e-4); const i = f | 0, k = f - i, A = c.a, o = c.o + i * c.S, p = o + c.S, d = this.a, Q = c.S - 3;
    for (let b = 0; b < Q; b += 4) { let x = A[o + b] + (A[p + b] - A[o + b]) * k, y = A[o + b + 1] + (A[p + b + 1] - A[o + b + 1]) * k, z = A[o + b + 2] + (A[p + b + 2] - A[o + b + 2]) * k, q = A[o + b + 3] + (A[p + b + 3] - A[o + b + 3]) * k; const g = (d[b] * x + d[b + 1] * y + d[b + 2] * z + d[b + 3] * q < 0 ? -w : w) / 32767; d[b] += x * g; d[b + 1] += y * g; d[b + 2] += z * g; d[b + 3] += q * g; }
    for (let j = Q; j < c.S; j++) d[j] += (A[o + j] + (A[p + j] - A[o + j]) * k) * w / 16000; this.w += w;
  }
}

/* ---------------- rig: arrays in model space (faces +Z, left is +X), metres ---------------- */
class Rig {
  constructor(gltf) {
    const g = this.scene = gltf.scene; this.b = []; let sk; g.traverse(o => { if (o.isSkinnedMesh) { sk = o.skeleton; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
    const add = (o, p) => { const i = this.b.length; this.b.push(o); this.par[i] = p; for (const c of o.children) if (c.isBone) add(c, i); }; this.par = []; add(sk.bones.find(b => b.name === 'Pelvis'), -1);
    const n = this.n = this.b.length; this.i = {}; this.b.forEach((o, i) => this.i[o.name] = i);
    this.lp = this.b.map(o => o.position.clone()); this.lq = this.b.map(o => o.quaternion.clone()); this.r0 = this.lq.map(q => q.clone()); this.p0 = this.lp.map(p => p.clone());
    this.mp = this.b.map(() => new V3()); this.mq = this.b.map(() => new Q4()); this.fk(); this.rmp = this.mp.map(p => p.clone()); this.rmq = this.mq.map(q => q.clone());
    this.hip = this.lp[0].y; this.map = bank().bones.map(b => this.i[b]);
    const I = this.i; this.leg = ['L', 'R'].map(s => ({ s, th: I[s + '_Thigh'], ca: I[s + '_Calf'], fo: I[s + '_Foot'], to: I[s + '_Toe0'] })); this.arm = ['L', 'R'].map(s => ({ s, cl: I[s + '_Clav'], up: I[s + '_Arm'], fo: I[s + '_Fore'], ha: I[s + '_Hand'], fi: [0, 1, 2, 3, 4].map(f => ['', '1', '2'].map(k => I[`${s}_Finger${f}${k}`])) }));
    const fs = this.rmp[this.leg[0].to].z - this.rmp[this.leg[0].fo].z; // ankle to ball
    const ank = this.leg.map(l => this.rmp[l.fo].y), am = Math.min(...ank); this.uneven = Math.abs(ank[0] - ank[1]) > .03;
    for (const l of this.leg) { const y0 = l.y0 = this.uneven ? this.rmp[l.fo].y - am : 0; l.a = this.p0[l.ca].length(); l.b = this.p0[l.fo].length(); const A = this.rmp[l.fo], T = this.rmp[l.to], iq = this.rmq[l.fo].clone().invert();
      l.H = new V3(A.x, y0, A.z - fs * .36).sub(A).applyQuaternion(iq); l.B = new V3(T.x, y0, T.z).sub(A).applyQuaternion(iq); l.T = new V3(T.x + (T.x - A.x) * .3, y0, T.z + fs * .5).sub(T).applyQuaternion(this.rmq[l.to].clone().invert()); l.fwd = new V3(T.x - A.x, 0, T.z - A.z).normalize().applyQuaternion(iq); }
    for (const a of this.arm) { a.a = this.p0[a.fo].length(); a.b = this.p0[a.ha].length(); v0.set(0, 1, 0).applyQuaternion(this.rmq[a.ha]); a.ps = v0.y < 0 ? 1 : -1; a.zs = Math.sign(this.p0[a.fi[1][0]].z - this.p0[a.fi[4][0]].z); a.kn = this.p0[a.fi[2][0]].x; } // palm = ps*Y, index side = zs*Z
  }
  fk() { const { par, lp, lq, mp, mq, n } = this; for (let i = 0; i < n; i++) { const p = par[i]; if (p < 0) { mp[i].copy(lp[i]); mq[i].copy(lq[i]); } else { mp[i].copy(lp[i]).applyQuaternion(mq[p]).add(mp[p]); mq[i].copy(mq[p]).multiply(lq[i]); } } }
  fkFrom(r) { const { par, lp, lq, mp, mq, n } = this; for (let i = r; i < n; i++) { const p = par[i]; if (i > r && p < r) break; if (p < 0) { mp[i].copy(lp[i]); mq[i].copy(lq[i]); } else { mp[i].copy(lp[i]).applyQuaternion(mq[p]).add(mp[p]); mq[i].copy(mq[p]).multiply(lq[i]); } } }
  set(pose, hipK = 1) { const a = pose.a, m = this.map; for (let k = 0; k < m.length; k++) { const i = m[k]; if (i === undefined) continue; this.lq[i].set(a[k * 4], a[k * 4 + 1], a[k * 4 + 2], a[k * 4 + 3]).normalize(); } const o = m.length * 4, w = pose.w || 1; this.lp[0].set(a[o] / w * this.hip, a[o + 1] / w * this.hip * hipK, a[o + 2] / w * this.hip); }
  // set model-space rotation of bone i (children follow)
  setM(i, q) { const p = this.par[i]; if (p < 0) this.lq[i].copy(q); else this.lq[i].copy(this.mq[p]).invert().multiply(q); this.fkFrom(i); }
  rot(i, ax, a) { if (!a) return; q0.setFromAxisAngle(ax, a).multiply(this.mq[i]); this.setM(i, q1.copy(q0)); }
  aim(i, from, to) { q0.setFromUnitVectors(v3.copy(from).normalize(), v4.copy(to).normalize()).multiply(this.mq[i]); this.setM(i, q1.copy(q0)); }
  // two bone IK. pole: direction the middle joint should point. returns distance the target was out of reach
  ik(a, b, c, T, pole) {
    const A = this.mp[a], L1 = this.p0[b].length(), L2 = this.p0[c].length(), d = v0.copy(T).sub(A), D = d.length(), L = clamp(D, Math.abs(L1 - L2) + 1e-3, (L1 + L2) * .9995); d.divideScalar(D || 1);
    const p = v1.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize(); const ca = clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const K = new V3().copy(A).addScaledVector(d, L1 * ca).addScaledVector(p, L1 * sa), E = new V3().copy(A).addScaledVector(d, L);
    this.aim(a, v2.copy(this.mp[b]).sub(A), K.clone().sub(A)); this.aim(b, v2.copy(this.mp[c]).sub(this.mp[b]), E.sub(this.mp[b])); return Math.max(0, D - (L1 + L2) * .9995);
  }
  write() { for (let i = 0; i < this.n; i++) this.b[i].quaternion.copy(this.lq[i]); this.b[0].position.copy(this.lp[0]); }
}

/* ---------------- gait analysis on the actual rig: contacts, strikes, true ground speed ---------------- */
function analyse(rig, name) {
  const c = bank().c[name], F = c.f - 1, P = new Pose(), H = [], B = [], out = { c, name, con: [], fy: 0, d: c.d };
  for (let f = 0; f < F; f++) { P.clear(); P.add(c, f / c.fps, 1); rig.set(P); rig.fk(); H[f] = []; B[f] = []; rig.leg.forEach((l, k) => { H[f][k] = l.H.clone().applyQuaternion(rig.mq[l.fo]).add(rig.mp[l.fo]); B[f][k] = l.B.clone().applyQuaternion(rig.mq[l.fo]).add(rig.mp[l.fo]); }); }
  const low = H.flatMap((h, f) => [0, 1].map(k => Math.min(h[k].y, B[f][k].y))).sort((a, b) => a - b); out.fy = low[(low.length * .04) | 0];
  const fk = out.fk = [0, 1].map(k => { if (!rig.uneven) return out.fy; const q = H.map((h, f) => Math.min(h[k].y, B[f][k].y)).sort((a, b) => a - b); return q[(q.length * .06) | 0]; }); // each leg has a floor of its own
  if (Math.abs(c.v) < .05) { out.v = 0; out.stand = true; out.con = [0, 1].map(() => new Float32Array(F).fill(1)); return out; }
  const v0r = c.v * rig.hip, th = .03 * rig.hip; let sv = 0, sn = 0; const ev = [];
  for (let k = 0; k < 2; k++) {
    const con = new Float32Array(F), vz = f => { const a = f, b = (f + 1) % F, q = H[a][k].y < B[a][k].y ? H : B; return b ? -(q[b][k].z - q[a][k].z) * c.fps : null; };
    for (let f = 0; f < F; f++) { const y = Math.min(H[f][k].y, B[f][k].y) - fk[k], v = vz(f) ?? vz(f - 1); con[f] = y < th && v > v0r * .55 ? 1 : 0; }
    for (let f = 0; f < F; f++) if (!con[f] && con[(f + F - 1) % F] && con[(f + 1) % F]) con[f] = 1; for (let f = 0; f < F; f++) if (con[f] && !con[(f + F - 1) % F] && !con[(f + 1) % F]) con[f] = 0;
    for (let f = 0; f < F; f++) if (con[f] && con[(f + 1) % F] && con[(f + F - 1) % F]) { const v = vz(f); if (v !== null) { sv += v; sn++; } }
    for (let f = 0; f < F; f++) if (con[f] && !con[(f + F - 1) % F]) ev.push([f / c.fps, k]); out.con[k] = con;
  }
  out.v = sn ? sv / sn : v0r; if (Math.abs(out.v / v0r - 1) > .25) out.v = v0r; ev.sort((a, b) => a[0] - b[0]); const L = ev.filter(e => e[1] === 0); out.n = Math.max(1, L.length);
  // phase events: L strike = k, following R strike = k + .5
  const T = []; L.forEach((e, i) => { const nx = L[i + 1]?.[0] ?? L[0][0] + c.d, r = ev.map(x => x[1] ? (x[0] < e[0] ? x[0] + c.d : x[0]) : -1).find(t => t > e[0] && t < nx); T.push([i, e[0]], [i + .5, r ?? (e[0] + nx) / 2]); }); T.push([out.n, T[0][1] + c.d]); out.T = T; out.stride = out.v * c.d / out.n; return out;
}
const phaseToTime = (g, p) => { p = ((p % g.n) + g.n) % g.n; const T = g.T; for (let i = 0; i < T.length - 1; i++) if (p <= T[i + 1][0]) return T[i][1] + (T[i + 1][1] - T[i][1]) * (p - T[i][0]) / (T[i + 1][0] - T[i][0]); return T[0][1]; };
const timeToPhase = (g, t) => { const T = g.T; t = T[0][1] + ((((t - T[0][1]) % g.d) + g.d) % g.d); for (let i = 0; i < T.length - 1; i++) if (t <= T[i + 1][1]) return T[i][0] + (T[i + 1][0] - T[i][0]) * (t - T[i][1]) / (T[i + 1][1] - T[i][1]); return 0; };
const conAt = (g, k, t) => { const a = g.con[k], F = a.length, f = (((t * g.c.fps) % F) + F) % F, i = f | 0; return a[i] + (a[(i + 1) % F] - a[i]) * (f - i); };

/* ---------------- a body that walks ---------------- */
class Body {
  constructor(gltf, clips) {
    this.root = new THREE.Group(); this.in = new THREE.Group(); this.in.rotation.y = PI; this.root.add(this.in); this.in.add(gltf.scene); this.rig = new Rig(gltf); this.P = new Pose(); this.U = new Pose(); this.g = {}; for (const n of clips) this.g[n] = analyse(this.rig, n);
    this.w = {}; this.t = {}; for (const n of clips) { this.w[n] = 0; this.t[n] = 0; } this.ph = 0; this.time = 0; this.steps = []; this.pos = new V3(); this.yaw = 0; this.first = true;
    this.f = this.rig.leg.map(() => ({ off: new V3(), yo: 0, aH: new V3(), aB: new V3(), c: 1, on: true, y: 0, py: 0, st: 0, hold: 0, dist: 0 })); this.drop = 0; this.move = 0;
  }
  onStep(cb) { this.steps.push(cb); }
  emit(k, kind) { for (const c of this.steps) c(k ? 'R' : 'L', kind); }
  w2m(p, o = new V3()) { const s = Math.sin(this.yaw + PI), c = Math.cos(this.yaw + PI); const x = p.x - this.pos.x, z = p.z - this.pos.z; return o.set(x * c - z * s, p.y - this.pos.y, x * s + z * c); }
  m2w(p, o = new V3()) { const s = Math.sin(this.yaw + PI), c = Math.cos(this.yaw + PI), x = p.x, z = p.z; return o.set(x * c + z * s + this.pos.x, p.y + this.pos.y, -x * s + z * c + this.pos.z); }
  // want: {clip:weight}; speed signed. master clip runs in its own time so real footfall rhythm survives; others are phase mapped
  blend(want, speed, dt, rate = 9) {
    let s = 0; const W = this.w, g = this.g; for (const n in W) { W[n] = damp(W[n], want[n] || 0, rate, dt); if (W[n] < .002 && !want[n]) W[n] = 0; s += W[n]; } if (this.first) { s = 0; for (const n in W) { W[n] = want[n] || 0; s += W[n]; } }
    let m = null, mw = 0, st = 0, sw = 0, gv = 0; for (const n in W) { W[n] /= s || 1; if (g[n].stand) continue; sw += W[n]; st += W[n] * g[n].stride; gv += W[n] * g[n].v; if (W[n] > mw) { mw = W[n]; m = n; } }
    this.move = sw; const P = this.P; P.clear(); let c0 = 0, c1 = 0;
    if (m) { this.lastStride = st / sw; const L = st / sw * (this.sk ?? 1), G = g[m]; let t = phaseToTime(G, this.ph); const lp = this.lope || 0; t += dt * speed / L * (G.stride / G.v) * (lp ? (1 + lp * Math.cos((this.ph - .12) * 2 * PI)) / Math.sqrt(1 - lp * lp) : 1); this.ph = timeToPhase(G, t) + Math.floor((this.ph) / G.n) * 0; }
    for (const n in W) { if (!W[n]) continue; const G = g[n]; let t; if (G.stand) t = this.t[n] += dt * (this.standRate || 1); else t = phaseToTime(G, this.ph * 1); P.add(G.c, t, W[n]); c0 += W[n] * conAt(G, 0, t); c1 += W[n] * conAt(G, 1, t); this.fy = (this.fy || 0); }
    let fy = 0; for (const n in W) fy += W[n] * g[n].fy; this.fy = fy; this.fk = [0, 1].map(k => { let y = 0; for (const n in W) y += W[n] * g[n].fk[k]; return y; }); this.con = [c0, c1]; this.P.w = 1; this.gv = gv;
  }
  // remember where the clip puts the feet before any procedural layer moves the pelvis
  cap() { const R = this.rig; R.fk(); (this.cf ||= R.leg.map(() => ({ p: new V3(), q: new Q4() }))).forEach((c, k) => { const l = R.leg[k]; c.p.copy(R.mp[l.fo]); c.q.copy(R.mq[l.fo]); const H = R.mp[l.th], d = v0.copy(c.p).sub(H).normalize(); (c.k ||= new V3()).copy(R.mp[l.ca]).sub(H); c.k.addScaledVector(d, -c.k.dot(d)); if (c.k.z < 0) c.k.z *= .2; }); }
  reset() { this.first = true; for (const f of this.f) { f.off.set(0, 0, 0); f.yo = 0; f.st = 0; f.hold = 0; f.lift = 0; f.on = true; f.c = 1; f.pyaw = undefined; } this.drop = 0; }
  place(s) { if (!this.first && (this.pos.x - s.pos.x) ** 2 + (this.pos.z - s.pos.z) ** 2 > 2.2) this.reset(); const py = this.pos.y; this.pos.copy(s.pos); this.ground = s.ground || null; if (this.ground && !this.first) this.pos.y = damp(py, s.pos.y, 25, this.dt || .016); this.yaw = s.yaw; this.root.position.copy(this.pos); this.root.rotation.y = s.yaw; }
  /* foot planting. Heel and ball each keep a world anchor while they carry weight; the swing foot lets go of its offset. */
  // floor under a foot: the higher tread under heel or ball carries it
  under(h, b) { return Math.max(this.ground(h.x, h.z), this.ground(b.x, b.z)) - this.pos.y; }
  stairs() { if (!this.ground) return 0; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), p = this.pos; return ss(.14, .24, Math.abs(this.ground(p.x - s * .3, p.z - c * .3) - this.ground(p.x + s * .3, p.z + c * .3))); }
  feet(dt, { speed = 0, kind = 'walk', stepAt = .11, drag = [0, 0], splay = [0, 0], toe = null, maxOff = .24 } = {}) {
    this.pz ??= 0; const R = this.rig, still = this.move < .35 || Math.abs(speed) < .04; let need = 0; const tg = [];
    R.leg.forEach((l, k) => {
      const f = this.f[k], A = this.cf[k].p.clone(), qF = this.cf[k].q.clone(); if (splay[k]) qF.premultiply(q0.setFromAxisAngle(Y, splay[k])); if (toe && toe[k]) { v0.copy(l.fwd).applyQuaternion(qF); qF.premultiply(q0.setFromAxisAngle(v1.set(v0.z, 0, -v0.x).normalize(), toe[k] * (.12 + .88 * f.c))); }
      if (!still) A.z = this.pz + (A.z - this.pz) * (this.sk ?? 1);
      const raw = f.hold > 0 ? 0 : this.con[k]; let c = still ? 1 : raw; const wasOn = f.on;
      // hysteresis so contact is a clean on/off with a short vertical ramp
      if (!still) { if (f.on && raw < .35) f.on = false; else if (!f.on && raw > .6) f.on = true; } if (f.hold > 0 && raw === 0 && this.con[k] < .3) f.hold = 0;
      const Aw = this.m2w(A), yawA = this.yaw;
      const pts = () => { q2.setFromAxisAngle(Y, f.yo); const h = l.H.clone().applyQuaternion(qF).applyQuaternion(q2), b = l.B.clone().applyQuaternion(qF).applyQuaternion(q2); q0.setFromAxisAngle(Y, this.yaw + PI); h.applyQuaternion(q0); b.applyQuaternion(q0); return [h.add(Aw).add(f.off), b.add(Aw).add(f.off)]; };
      if (still) {
        if (!f.on && f.st <= 0) { f.st = .001; f.s0 = f.off.clone(); f.y0 = f.yo; } // stopped in mid swing: finish as a short step
        if (f.st > 0) { const D = .30; f.st += dt / D; const u = Math.min(1, f.st), e = u * u * (3 - 2 * u); f.off.copy(f.s0).multiplyScalar(1 - e); f.yo = f.y0 * (1 - e); f.lift = Math.sin(PI * u) * (.03 + Math.min(.05, f.s0.length() * .25)); if (u >= 1) { f.st = 0; f.lift = 0; f.on = true; const [h, b] = pts(); f.aH.copy(h); f.aB.copy(b); f.pyaw = yawA; this.emit(k, 'walk'); } }
      } else { f.st = 0; f.lift = 0; }
      let landed = false;
      if (f.on && f.st <= 0) {
        if (!wasOn && !still) { const [h, b] = pts(); f.aH.copy(h); f.aB.copy(b); f.pyaw = yawA; landed = true; this.emit(k, kind); }
        f.yo = clamp(f.yo - wrap(yawA - (f.pyaw ?? yawA)), -.9, .9); f.pyaw = yawA; const [h, b] = pts(), kb = this.first ? 0 : ss(-.004, .012, h.y - b.y); if (this.first) { f.aH.copy(h); f.aB.copy(b); }
        v0.copy(f.aH).sub(h).multiplyScalar(1 - kb).addScaledVector(v1.copy(f.aB).sub(b), kb); v0.y = 0; f.off.add(v0); h.add(v0); b.add(v0); f.aH.lerp(h, kb); f.aB.lerp(b, 1 - kb);
        if (still) { const o = this.f[1 - k]; if ((f.off.length() > stepAt || Math.abs(f.yo) > .42) && !(o.st > 0)) { f.st = .001; f.s0 = f.off.clone(); f.y0 = f.yo; } }
        else if (f.off.length() > maxOff) { f.on = false; f.hold = 1; }
      } else if (!still) { const r = (4 + Math.abs(speed) * 5) * 1.35 * ss(-.01, .11, f.air || 0); f.off.multiplyScalar(Math.exp(-r * dt)); f.yo *= Math.exp(-r * dt); f.pyaw = yawA; }
      f.c = damp(f.c, f.on && f.st <= 0 ? 1 : 0, 26, dt);
      q2.setFromAxisAngle(Y, f.yo); qF.premultiply(q2); const s = Math.sin(this.yaw + PI), cc = Math.cos(this.yaw + PI), T = A.clone(); T.x += f.off.x * cc - f.off.z * s; T.z += f.off.x * s + f.off.z * cc; T.y -= this.fk[k];
      let gy = 0; if (this.ground) { const [h, b] = pts(), g = this.under(h, b); if (this.first) f.gw = g + this.pos.y; if (f.on && f.st <= 0) { if (landed || f.gw === undefined) f.gw = g + this.pos.y; f.gs = damp(f.gs ?? f.gw, f.gw, 40, dt); } else { const up = g + this.pos.y; f.gs = up > (f.gs ?? up) ? damp(f.gs ?? up, up, 26, dt) : damp(f.gs ?? up, up, 9, dt); f.gw = up; } gy = f.gs - this.pos.y; }
      const sole = () => { const h = v0.copy(l.H).applyQuaternion(qF).y, b = v1.copy(l.B).applyQuaternion(qF).y; return T.y + Math.min(h, b); }; let mn = sole();
      if (drag[k]) T.y -= Math.max(0, mn - .004) * drag[k]; mn = sole(); f.air = f.on ? 0 : (f.air || 0) + dt; const clr = !still && !f.on && !drag[k] ? (toe && toe[k] ? .034 : .014) * ss(-.02, .06, f.air) : 0; T.y += mn < clr ? clr - mn : -mn * f.c; T.y += (f.lift || 0) + gy; tg[k] = { T, qF, mn };
      const L = (l.a + l.b) * .997, H = R.mp[l.th], hh = Math.hypot(T.x - H.x, T.z - H.z); if (f.c > .4 || still) { const mv = Math.sqrt(Math.max(.01, L * L - hh * hh)); need = Math.max(need, (H.y - T.y - mv) * (still ? 1 : f.c)); }
    });
    this.drop = need > this.drop ? damp(this.drop, need, 30, dt) : damp(this.drop, need, 7, dt); if (this.first) this.drop = need; const D = Math.max(this.drop, need * .9); if (D > 0) { R.lp[0].y -= D; R.fk(); }
    R.leg.forEach((l, k) => { const { T, qF } = tg[k], pole = this.cf[k].k.clone(); const fw = v3.copy(l.fwd).applyQuaternion(qF).setY(0).normalize().clone(); pole.multiplyScalar(9).addScaledVector(fw, .6);
      R.ik(l.th, l.ca, l.fo, T, pole.lengthSq() < .01 ? fw : pole); R.setM(l.fo, qF); const f = this.f[k]; // toes stay on the floor while the heel comes up
      const gy = this.ground ? f.gs - this.pos.y : 0, Tt = v0.copy(l.T).applyQuaternion(R.mq[l.to]).add(R.mp[l.to]), by = R.mp[l.to].y - gy; Tt.y -= gy; if (Tt.y < 0 && by < .06) { const a = Math.asin(clamp((by - Tt.y) / l.T.length(), -1, 1)) - Math.asin(clamp(by / l.T.length(), -1, 1)); v1.copy(l.fwd).applyQuaternion(qF).setY(0).normalize(); R.rot(l.to, v2.set(v1.z, 0, -v1.x).clone(), -a); } });
  }
  bend(ax, a, k = [.4, .33, .27]) { const R = this.rig, I = R.i; R.rot(I.Spine, ax, a * k[0]); R.rot(I.Spine1, ax, a * k[1]); R.rot(I.Spine2, ax, a * k[2]); }
  headQ() { const R = this.rig; return R.mq[R.i.Head]; }
  // turn neck and head so the face points along yaw/pitch (model space); w = how much of it
  look(yaw, pitch, roll, w = 1, neck = .38) {
    const R = this.rig, I = R.i; this.hf ||= new V3(0, 0, 1).applyQuaternion(R.rmq[I.Head].clone().invert()); const f = v0.copy(this.hf).applyQuaternion(R.mq[I.Head]); const cy = Math.atan2(f.x, f.z), cp = Math.asin(clamp(f.y, -1, 1)); const dy = wrap(yaw - cy) * w, dp = (pitch - cp) * w;
    for (const [b, k] of [[I.Neck, neck], [I.Head, 1 - neck]]) { R.rot(b, Y, dy * k); const h = cy + dy * (b === I.Neck ? neck : 1); R.rot(b, v1.set(-Math.cos(h), 0, Math.sin(h)).clone(), dp * k); if (roll) R.rot(b, v1.set(Math.sin(h), 0, Math.cos(h)).clone(), roll * k); }
  }
  // place a hand: T = grip centre (model), X-fingers dir, palm normal; w blend; returns error in metres
  hand(k, T, dir, palm, w, pole, gripOff) {
    const R = this.rig, a = R.arm[k]; if (w < .001) return 0; const px = v0.copy(dir).normalize().clone(), pn = palm.clone().addScaledVector(px, -palm.dot(px)).normalize(), z = new V3().crossVectors(px, pn.clone().multiplyScalar(a.ps));
    m0.makeBasis(px, pn.clone().multiplyScalar(a.ps), z); const q = new Q4().setFromRotationMatrix(m0), g = gripOff || (a.go ||= new V3(a.kn * .86, a.ps * .031, 0)), W = T.clone().sub(g.clone().applyQuaternion(q)); const cur = R.mp[a.ha].clone(), cq = R.mq[a.ha].clone(); if (w < 1) { W.lerpVectors(cur, W, w); q.slerp(cq, 1 - w); }
    // shoulder reaches with the arm
    const S = R.mp[a.up], d = v1.copy(W).sub(S).length(), L = a.a + a.b; if (d > L * .9) { const e = Math.min(.5, (d - L * .9) / R.p0[a.up].length()); const c = R.mp[a.cl], t = v2.copy(W).sub(c).normalize().clone(), f = v3.copy(S).sub(c).normalize().clone(); q0.setFromUnitVectors(f, f.clone().lerp(t, e * .6).normalize()).multiply(R.mq[a.cl]); R.setM(a.cl, q0.clone()); }
    const pl = w < 1 ? pole.clone().multiplyScalar(w).addScaledVector(v3.copy(R.mp[a.fo]).sub(R.mp[a.up]).normalize(), 1 - w) : pole; R.ik(a.up, a.fo, a.ha, W, pl);
    q0.copy(R.mq[a.fo]).invert().multiply(q); const tw = wrap(2 * Math.atan2(q0.x, q0.w)); v3.set(1, 0, 0).applyQuaternion(R.mq[a.fo]); R.rot(a.fo, v3.clone(), clamp(tw, -1.9, 1.9) * .55); R.setM(a.ha, q); return R.mp[a.ha].distanceTo(W);
  }
  // curl fingers toward the palm. c=[base,mid,tip] radians; spread; thumb wraps under
  curl(k, c, w = 1, thumb = 1, each) { const R = this.rig, a = R.arm[k]; if (!a.fi[1][0]) return; for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const i = a.fi[f][j], th = Math.min(1, thumb); const e = each ? each(f, j) : 0; let g = (c[j] + e) * w; if (f) q0.setFromAxisAngle(Z, g * a.ps); else { q0.setFromAxisAngle(Z, (j ? c[j] * .55 : .15) * a.ps * w * th + e * .5); if (!j) q0.premultiply(q1.setFromAxisAngle(X, -.75 * a.zs * a.ps * th * w)); if (thumb > 1) { const tw = (thumb - 1) * w, G = THUMB[j]; q0.multiply(q1.setFromEuler(EU.set(G[0] * a.zs * a.ps * tw, G[1] * a.zs * tw, G[2] * a.ps * tw))); } } R.lq[i].copy(R.r0[i]).multiply(q0); } R.fkFrom(a.ha); }
  // measured drift of the planted sole (diagnostics; tools/actors_test.js prints it)
}

const EU = new THREE.Euler(), THUMB = [[.293, -.555, -.248], [-.015, -.104, -.855], [-.059, .268, .28]]; // solved so the thumb closes under a 4.4 cm bar
/* ---------------- mother ---------------- */
function mumPatch(m, s, u, t) { if (isHair(m) && m.normalMap) hairShader(s); s.uniforms.uFP = u; s.uniforms.uTor = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHead,aTor;varying float vHead,vTor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead=aHead;vTor=aTor;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHead,vTor;uniform float uFP,uTor;').replace('#include <map_fragment>', 'if(uFP>.5&&(vHead>.35||vTor>uTor))discard;\n#include <map_fragment>'); }
function Mother(gltf, torchMesh, ctx, props) {
  // first person: her own head, hair and neck stop drawing for the camera but still throw a shadow
  const FP = { on: false, u: { value: 0 }, t: { value: 9 }, e: new V3(), f: true, m: new V3() };
  gltf.scene.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry.attributes, nm = o.skeleton.bones.map(b => b.name), a = new Float32Array(g.position.count), tr = new Float32Array(g.position.count); for (let i = 0; i < a.length; i++) { let w = 0; for (let k = 0; k < 4; k++) if (/Head|Eye|Jaw|^Hr/.test(nm[g.skinIndex.getComponent(i, k)])) w += g.skinWeight.getComponent(i, k); else if (nm[g.skinIndex.getComponent(i, k)] === 'Neck' && /head/.test(o.material.name)) w += g.skinWeight.getComponent(i, k) * .9; a[i] = w; let q = 0; for (let k = 0; k < 4; k++) if (/Spine1|Spine2|Neck|Clav/.test(nm[g.skinIndex.getComponent(i, k)])) q += g.skinWeight.getComponent(i, k) * (/Clav/.test(nm[g.skinIndex.getComponent(i, k)]) ? .62 : 1); tr[i] = q; } o.geometry.setAttribute('aHead', new THREE.BufferAttribute(a, 1)); o.geometry.setAttribute('aTor', new THREE.BufferAttribute(tr, 1));
    const m = o.material; if (m.userData.fp) return; m.userData.fp = 1; m.onBeforeCompile = s => mumPatch(m, s, FP.u, FP.t); m.customProgramCacheKey = () => isHair(m) ? 'mumfph' : 'mumfp'; });
  let bag = null; gltf.scene.traverse(o => { if (o.isSkinnedMesh && /bag/.test(o.material.name)) { bag = new THREE.Box3(); const p = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < ix.count; i++) bag.expandByPoint(v0.fromBufferAttribute(p, ix.getX(i))); } });
  const B = new Body(gltf, ['fw_slow', 'fw', 'fw_fast', 'fr_slow', 'fr', 'fi', 'fi_look', 'fi_nerv']), R = B.rig, I = R.i, G = B.g;
  const hang = Hair(B, DRY, (seg, at) => { const p = R.rmp, s2 = p[I.Spine2], a = p[I.L_Arm], b = p[I.R_Arm], q = [seg(I.Neck, at(p[I.Neck], 0, -.04, 0), p[I.Head].clone(), .055), seg(I.Head, at(p[I.Head], 0, .02, .035), at(p[I.Head], 0, .11, .03), .078), seg(I.Spine2, b.clone().lerp(a, .08), a.clone().lerp(b, .08), .062), seg(I.Spine2, at(s2, -.07, .02, .0), at(s2, .07, .02, .0), .10)]; if (bag) { const r = .05, y = bag.max.y - r - .03, z = (bag.min.z + bag.max.z) / 2 + .01, x = bag.max.x - r - .02; q.push(seg(I.Spine2, new V3(-x, y, z), new V3(x, y, z), r)); } return q; });
  if (props) { props.root.visible = false; B.in.add(props.root); }
  const torch = new THREE.Object3D(); torch.name = 'torch'; B.root.add(torch); if (torchMesh) { torch.add(torchMesh); } if (ctx.club) { torch.add(ctx.club); ctx.club.visible = false; }
  const gait = ['fw_slow', 'fw', 'fw_fast', 'fr_slow', 'fr'].sort((a, b) => G[a].v - G[b].v);
  const S = { push: 0, wl: 0, wr: 0, light: 0, crouch: 0, reach: 0, comfort: 0, sp: 0, acc: { x: 0, v: 0 }, lean: { x: 0, v: 0 }, turn: { x: 0, v: 0 }, hy: { x: 0, v: 0 }, hp: { x: 0, v: 0 }, ay: { x: 0, v: 0 }, ap: { x: -.08, v: 0 }, ex: 0, br: 0, idle: 'fi', idleT: 4, lookT: 1, lk: [0, 0], snap: 0, blink: 1, eyeY: 0, eyeP: 0 };
  const err = [0, 0], T = [new V3(), new V3()];
  function update(dt, s) {
    dt = Math.min(dt, .1); B.time += dt; const t = B.time;
    // tasks at the stroller: step in until the seat is within arm's reach
    { const near = /^(unload|strap[YO]|open|feed|drink|pick|put)$/.test(s.act || '') && ctx.stroller, lim = /unload|strap/.test(s.act || '') ? .92 : .76; S.adv ||= new V3(); if (near) { const q = s.act === 'open' ? ctx.stroller.seat(0, v4).lerp(ctx.stroller.seat(1), .5) : ctx.stroller.seat(s.act === 'strapO' || (s.act === 'unload' && (s.actK || 0) > .52) || (!/unload|strap/.test(s.act) && s.kid !== 'younger') ? 0 : 1, v4), dx = q.x - s.pos.x, dz = q.z - s.pos.z, d = Math.hypot(dx, dz), k = Math.max(0, d - lim) / (d || 1); S.adv.x = damp(S.adv.x, dx * k, 8, dt); S.adv.z = damp(S.adv.z, dz * k, 8, dt); } else S.adv.multiplyScalar(Math.exp(-7 * dt)); if (S.adv.lengthSq() > 1e-5) s = { ...s, pos: s.pos.clone().add(S.adv) }; }
    B.place(s); const v = s.speed || 0, av = Math.abs(v), fear = clamp(s.fear || 0, 0, 1), turn = s.turn || 0;
    const a = dt > 0 ? (v - S.sp) / dt : 0; S.sp = v; spring(S.acc, clamp(a, -7, 7), 11, 1, dt); const cr = s.gait === 'crouch' ? 1 : 0; S.crouch = damp(S.crouch, cr, 6, dt); S.push = damp(S.push, s.pushing ? 1 : 0, 9, dt); S.reach = damp(S.reach, s.act === 'reach' ? 1 : 0, 6, dt); S.comfort = damp(S.comfort, s.act === 'comfort' ? 1 : 0, 3.5, dt);
    if (B.first || S.fresh) { S.fresh = false; S.sp = v; S.wl = S.wr = S.push = s.pushing ? 1 : 0; S.crouch = s.gait === 'crouch' ? 1 : 0; S.light = s.light && !s.pushing ? 1 : 0; }
    if (s.act === 'swing') { if (S.swP !== 'swing') S.sw = 0; } S.swP = s.act; if (S.sw !== undefined && S.sw < .5) S.sw += dt; const sw = S.sw !== undefined && S.sw < .5 ? S.sw : -1; S.haul = damp(S.haul || 0, s.act === 'haul' ? 1 : 0, 6, dt); S.carry = damp(S.carry || 0, s.act === 'haul' || s.act === 'hip' || s.act === 'sing' || s.act === 'unload' && (s.actK || 0) > .5 || (s.act === 'pick' || s.act === 'lift') && (s.actK || 0) > .72 ? 1 : 0, 6, dt); S.sing = damp(S.sing || 0, s.act === 'sing' ? 1 : 0, 3.5, dt);
    S.ex = clamp(S.ex + dt * (av > 2 ? .16 : -.07), 0, 1); // exertion
    /* base motion */
    const want = {}; if (av > .06) { let i = 0; while (i < gait.length - 2 && av > G[gait[i + 1]].v) i++; const A = G[gait[i]], C = G[gait[i + 1]], k = clamp((av - A.v) / (C.v - A.v), 0, 1); const ramp = ss(.02, .45, av); want[gait[i]] = (1 - k) * ramp; want[gait[i + 1]] = k * ramp; if (ramp < 1) want.fi = 1 - ramp; }
    else { S.idleT -= dt; if (S.idleT < 0) { S.idle = fear > .45 ? 'fi_nerv' : S.idle === 'fi' && rnd() < .6 ? 'fi_look' : 'fi'; S.idleT = S.idle === 'fi_look' ? 4.4 : rr(4, 8); } want[fear > .55 ? 'fi_nerv' : S.idle] = 1; }
    B.dt = dt; const stair = S.stair = damp(S.stair || 0, B.stairs(), 8, dt), wst = Math.max(.2, B.lastStride || 1.4); B.sk = lerp(1 - .32 * S.crouch, clamp((av > 1.5 ? 1.2 : .6) / wst, .3, 1), stair); B.standRate = 1 + fear * .25; B.blend(want, v, dt, av > .06 ? 11 : 6); R.set(B.P); B.cap();
    /* weight and posture on the pelvis */
    const push = S.push, C = S.crouch, run0 = ss(1.9, 2.6, av), lean = spring(S.lean, clamp(push * (.05 + .06 * Math.min(1, av) + .07 * run0) + S.acc.x * .035 * (1 + push) + run0 * .13, -.16, .42), 9, .9, dt); spring(S.turn, clamp(turn, -2.5, 2.5), 8, 1, dt);
    R.lp[0].y -= C * (.24 + .03 * Math.sin(t * 1.7) * 0) * R.hip / .93 + Math.max(0, S.acc.x) * .006 * push + S.comfort * .05; R.lp[0].z += -C * .10 + lean * .22 - S.comfort * .02 + Math.min(0, S.acc.x) * .008; R.fk();
    R.rot(I.Pelvis, X, lean * .55 + C * .22 + S.comfort * .16); R.rot(I.Pelvis, Z, S.turn.x * Math.min(1.4, av) * .028); 
    // clip arms swing the chest against the hips; with both hands on the bar the chest is held squarer
    const br = S.br += dt * (1.45 + 2.6 * Math.max(fear, S.ex * .9)), ba = .010 + .020 * Math.max(fear, S.ex), breath = Math.sin(br) + .25 * Math.sin(br * 2);
    if (push > .01) for (const b of ['Spine1', 'Spine2']) { const i = I[b]; const f = v0.set(0, 0, 1).applyQuaternion(q0.copy(R.mq[i]).multiply(q1.copy(R.rmq[i]).invert())); R.rot(i, Y, -Math.atan2(f.x, f.z) * .45 * push); }
    let swT = null, swl = 0; if (sw >= 0) { swT = s.aim ? B.w2m(s.aim).clone() : new V3(-.05, .5, .7); swl = clamp((1.05 - swT.y) / .95, 0, 1) * ss(0, .15, sw) * (1 - ss(.26, .5, sw)); const _ = FP.on && (swl *= .4), k = sw < .10 ? -ss(0, .10, sw) : -1 + 1.9 * ss(.10, .19, sw) - .9 * ss(.24, .5, sw); R.lp[0].y -= swl * .36; R.lp[0].z += swl * .04; R.fk(); R.rot(I.Pelvis, X, swl * .30); B.bend(X, swl * .78); B.bend(Y, k * .42); }
    // short tasks: hands under a child's arms, between seat, hip and floor. _move tells the child where it is
    const TK = { unload: 1, strapY: 1, lift: 1, strapO: 1, open: 1, feed: 1, drink: 1, pick: 1, put: 1 }, kid = s.kid === 'younger' ? 1 : 0, yS = ctx.stroller ? ctx.stroller.root.rotation.y : 0, kA = clamp(s.actK ?? 0, 0, 1); S.task = damp(S.task || 0, TK[s.act] ? 1 : 0, 9, dt); let mv = null, tf = 0, foc = null, meal = null;
    if (TK[s.act] && ctx.stroller) { const hipW = i => { const q = R.mp[0]; return B.m2w(new V3(q.x + HIP.x + (i ? 0 : .035), q.y + HIP.y - (i ? 0 : .055), q.z + HIP.z)); }, seat = i => ctx.stroller.seat(i), arc = (a, b, u, h) => a.clone().lerp(b, u).add(new V3(0, Math.sin(PI * u) * h, 0)); let who = 1, u = 0, A, C, from = 'hip', busy = 0;
      if (s.act === 'unload') { from = 'seat'; if (kA < .52) { who = 1; u = ss(.16, .46, kA); A = seat(1); C = hipW(1); tf = ss(0, .14, kA) * (1 - u); } else { who = 0; u = ss(.64, .96, kA); A = seat(0); C = B.m2w(new V3(-.36, .47, .22)); tf = ss(.52, .62, kA) * (1 - u * .45); } }
      else if (s.act === 'lift') { who = 0; from = 'floor'; u = ss(.28, .92, kA); A = B.m2w(new V3(.05, .46, .50)); C = hipW(0); tf = ss(0, .25, kA) * (1 - u); }
      else if (s.act === 'pick') { who = kid; from = 'seat'; u = ss(.30, .92, kA); A = seat(who); C = hipW(who); tf = ss(0, .28, kA) * (1 - u); }
      else if (s.act === 'put') { who = kid; u = ss(.05, .66, kA); A = hipW(who); C = seat(who); tf = u * (1 - ss(.80, 1, kA)); }
      else if (s.act === 'open') { foc = ctx.stroller.lip(0).lerp(ctx.stroller.lip(1), .5); tf = ss(0, .24, kA) * (1 - ss(.50, .86, kA)) * .7; }
      else if (s.act === 'feed' || s.act === 'drink') { const mth = ctx.stroller.mouth(kid); foc = mth; const g = ss(.16, .42, kA) * (1 - ss(.78, .97, kA)); tf = g * .9; meal = { who: kid, at: mth, g, on: kA > .05 && kA < .97, bite: ss(.48, .62, kA), drink: s.act === 'drink' }; }
      else { who = s.act === 'strapY' ? 1 : 0; const c = s.act === 'strapY' ? .42 : .5; u = ss(.05, c, kA); A = hipW(who); C = seat(who); tf = u * (1 - ss(.88, 1, kA)); busy = kA > c ? 1 : 0; }
      if (A) mv = { who, u, from, busy, P: arc(A, C, u, .20), dy: wrap(-1.22 + s.yaw - yS), turn: wrap(yS - s.yaw + 1.22), tf, one: s.act === 'unload' && who === 0, also: s.act === 'unload' && who === 0 ? { who: 1, u: 1, P: hipW(1), dy: wrap(-1.22 + s.yaw - yS) } : null }; }
    Mm._move = mv; Mm._feed = meal && meal.g > .35 ? meal : null; if (mv && !foc) foc = mv.P; if (tf > .01) { const q = B.w2m(foc); const low = clamp((1.15 - q.y) / .8, 0, 1); R.lp[0].y -= tf * low * .16; R.fk(); B.bend(X, tf * (.30 + .62 * low)); B.bend(Y, tf * clamp(Math.atan2(q.x, Math.max(.2, q.z)), -.6, .6) * .7);
      if (/^(open|feed|drink|pick|put)$/.test(s.act)) { // from the front: hips go back, and she bends until the shoulders are within arm's reach
        const lift = s.act === 'open' ? 0 : s.act === 'pick' || s.act === 'put' ? .17 : .04; for (let i = 0; i < (s.act === 'open' ? 2 : 4); i++) { const a = R.mp[I.L_Arm], c = R.mp[I.R_Arm], d = Math.hypot((a.x + c.x) / 2 - q.x, (a.y + c.y) / 2 - q.y - lift, (a.z + c.z) / 2 - q.z) - .50; if (d < .01) break; const e = tf * Math.min(.30, d * .9); R.lp[0].z -= e * .16; R.lp[0].y -= e * .10; R.fk(); R.rot(I.Pelvis, X, e * .45); B.bend(X, e * .75); } } }
    const wob = (s.wob || 0) * S.haul; if (wob > .01) { B.bend(Z, wob * .22 * Math.sin(t * 3.7)); B.bend(X, wob * .12 * Math.sin(t * 5.1)); }
    if (S.carry > .01) { B.bend(Z, -.10 * S.carry); R.rot(I.Pelvis, Z, .05 * S.carry); } // hip pushed out under the child
    /* a slow lullaby sway: weight goes from foot to foot, knees give, she curls round the child */
    if (S.sing > .01) { const w = S.sing, r = Math.sin(t * 1.75), r2 = Math.cos(t * 1.75); R.lp[0].x += w * .042 * r; R.lp[0].y -= w * (.022 + .012 * Math.abs(r)); R.fk(); R.rot(I.Pelvis, Z, -w * .045 * r); R.rot(I.Pelvis, Y, w * .07 * r2); B.bend(Z, w * .075 * r); B.bend(Y, w * (.10 + .06 * r2)); B.bend(X, w * .07); }
    if (S.haul > .01) { B.bend(Y, .22 * S.haul); B.bend(X, .20 * S.haul); B.bend(Z, .06 * S.haul); }
    B.bend(X, lean * .9 + C * .42 + S.comfort * .62 + S.reach * .14 + breath * ba + fear * .05); B.bend(Y, S.turn.x * .10 - S.reach * -.12); B.bend(Z, S.turn.x * Math.min(1.5, av) * .02);
    /* feet and legs */
    B.feet(dt, { speed: v, kind: av > 2 ? 'run' : 'walk' });
    /* shoulders: up with fear and breath */
    for (const a of R.arm) R.rot(a.cl, Z, (a.s === 'L' ? 1 : -1) * (fear * .13 + S.ex * .04 + breath * ba * .8));
    for (const a of R.arm) R.rot(a.up, X, -(lean * 1.0 + C * .62 + S.comfort * .5));
    /* where she looks */
    S.lookT -= dt; const kids = ctx.stroller && ctx.stroller.root, mon = ctx.monster && ctx.monster.root.visible ? ctx.monster.root.position : null; let ly = null, lp = -.06, fast = 5.5;
    if (FP.on) { S.what = 'fwd'; S.lookT = 1; }
    if (S.lookT < 0) { const r = rnd(); S.what = s.pushing && r < .28 ? 'kids' : mon && fear > .2 && r < .30 + fear * .5 ? 'mon' : r < .75 ? 'side' : 'fwd'; S.lookT = S.what === 'kids' ? rr(.7, 1.3) : S.what === 'mon' ? rr(.5, 1.4) : rr(.8, 2.6) * (1.2 - fear * .6); S.lk = [rr(.35, .95) * (rnd() < .5 ? -1 : 1) * (av > 2 ? .55 : 1), rr(-.16, .1)]; }
    const to = p => { B.w2m(p, v0); const hd = R.mp[I.Head]; return [Math.atan2(v0.x - hd.x, v0.z - hd.z), Math.atan2(v0.y - hd.y, Math.hypot(v0.x - hd.x, v0.z - hd.z))]; };
    if (S.comfort > .4 && kids) { ly = to(v1.set(0, .75, -.05).applyMatrix4(kids.matrixWorld)); fast = 6; } else if (S.what === 'mon' && mon && fear > .15) { ly = to(v1.copy(mon).setY(1.9)); fast = 9 + fear * 8; } else if (S.what === 'kids' && kids && kids.position.distanceTo(B.pos) < 2.2) { ly = to(v1.set(rnd() < .5 ? .1 : -.1, .8, 0).applyMatrix4(kids.matrixWorld)); } else if (S.what === 'side') ly = S.lk; else ly = [clamp(S.turn.x * .28, -.6, .6), -.08];
    if (foc && !FP.on) { ly = to(foc); fast = 9; } else if (s.act === 'sing') { ly = [.80 + .05 * Math.sin(t * .9), -.58]; fast = 3.5; }
    if (s.aim && !s.pushing && !foc && s.act !== 'sing' && S.what !== 'mon') { const q = to(s.aim); ly = [q[0] * .85, clamp(q[1], -.5, .4)]; fast = 8; }
    let hy = clamp(ly[0] + clamp(turn * .18, -.35, .35), -1.35, 1.35), hp = clamp(ly[1], -1.05, .45) - C * .02; spring(S.hy, hy, fast, .85, dt); spring(S.hp, hp, fast, .9, dt);
    if (Math.abs(S.hy.x) > .8) B.bend(Y, (S.hy.x - Math.sign(S.hy.x) * .8) * .5); B.look(S.hy.x, S.hp.x, -S.hy.x * .06 + S.turn.x * .02, .92);
    // eyes get there first, lids blink
    S.blink -= dt; if (S.blink < -.12) S.blink = rr(1.4, 4.5) * (1 - fear * .5); S.eyeY = damp(S.eyeY, clamp(hy - S.hy.x, -.5, .5), 25, dt); for (const e of ['LEye', 'REye']) if (I[e]) { R.lq[I[e]].copy(R.r0[I[e]]); R.fkFrom(I[e]); R.rot(I[e], Y, S.eyeY); }
    const lid = Math.max(.18 * (1 - fear), S.blink < 0 ? Math.sin(PI * clamp(-S.blink / .12, 0, 1)) : 0); /* she has not slept */ for (const e of ['LEyeBlinkTop', 'REyeBlinkTop']) if (I[e]) R.lp[I[e]].copy(R.p0[I[e]]).x += -.0135 * lid + .002 * fear;
    if (I.MJaw) { R.lq[I.MJaw].copy(R.r0[I.MJaw]); R.fkFrom(I.MJaw); R.rot(I.MJaw, X, S.sing * (.05 + .10 * Math.max(0, Math.sin(t * 2.9)) * (.6 + .4 * Math.sin(t * 1.1))) + .02 + .10 * Math.max(fear * .6, S.ex) * (.6 + .4 * Math.sin(br))); }
    /* hands */
    const gl = ctx.stroller && ctx.stroller.gripL, gr = ctx.stroller && ctx.stroller.gripR; const wantL = s.pushing && !/haul|hip|sing/.test(s.act || '') && !TK[s.act] ? 1 : 0, freeR = !!TK[s.act] || s.act === 'sing' || s.act === 'reach' || s.act === 'comfort' || s.act === 'haul' || sw >= 0 || !!s.phoneUp; S.wl += clamp(wantL - S.wl, -dt * 3.6, dt * 3.2); S.wr += clamp((s.pushing && !freeR ? 1 : 0) - S.wr, -dt * 3.6, dt * 2.9);
    if (sw >= 0) S.wr = Math.max(0, S.wr - dt * 16); const ph = s.phoneUp && sw < 0 ? 1 : 0; S.ph = damp(S.ph || 0, ph, 8, dt); const tw = (s.light && !s.pushing || ph) && sw < 0 && (ph || !freeR) ? 1 : 0; S.light = damp(S.light, tw, 7, dt); err[0] = err[1] = 0; let g0 = [.18, .28, .2], relax = [[...g0], [...g0]];
    for (let k = 0; k < 2; k++) { B.curl(k, [.16 + fear * .25, .3 + fear * .3, .22], 1, .25); }
    if (gl) for (let k = 0; k < 2; k++) { const w = ss(0, 1, k ? S.wr : S.wl); if (w <= 0) continue; const g = k ? gr : gl; g.updateWorldMatrix(true, false); B.w2m(v4.setFromMatrixPosition(g.matrixWorld), T[k]); if (w < 1) T[k].y += Math.sin(PI * w) * .05; const sd = k ? -1 : 1;
      B.hand(k, T[k], v0.set(-sd * .10, .30 - C * .2, .95).clone(), v1.set(0, -.95, .30).clone(), w, v2.set(sd * (.36 + .1 * C), -.85, -.40).clone()); B.curl(k, [1.10, 1.42, .92], ss(.55, 1, w), 2); if (w >= 1) { const a = R.arm[k]; err[k] = v0.copy(a.go).applyQuaternion(R.mq[a.ha]).add(R.mp[a.ha]).distanceTo(T[k]); } }
    /* torch hand: lagging aim, elbow tucked, beam pivot at the lens */
    const ad = v0.set(0, -.10, 1); if (s.aim) { B.w2m(s.aim, ad); ad.sub(v1.set(-.2, R.mp[I.Spine1].y, .2)).normalize(); } let ay = clamp(Math.atan2(ad.x, ad.z), -1.25, 1.25), ap = clamp(Math.asin(clamp(ad.y, -1, 1)), -.8, .6); spring(S.ay, ay, 10, .72, dt); spring(S.ap, ap, 10, .72, dt);
    const bob = Math.sin(this.ph2 = B.ph * 2 * PI * 2) * .012 * Math.min(1, av), tr = (.004 + .010 * fear) * Math.sin(t * 9.3) + .004 * fear * Math.sin(t * 23), yy = S.ay.x + tr, pp = S.ap.x + bob + tr * .6, dir = new V3(Math.sin(yy) * Math.cos(pp), Math.sin(pp), Math.cos(yy) * Math.cos(pp));
    const fist = (k, P, w) => { const sd = k ? 1 : -1, pn = FP.on ? new V3(.42 * sd, -.9, .1) : new V3(.92 * sd, -.38, .1), ang = FP.on ? .72 : 1.02; pn.addScaledVector(dir, -pn.dot(dir)).normalize(); const side = new V3().crossVectors(dir, pn).multiplyScalar(Math.sin(ang)), fd = dir.clone().multiplyScalar(Math.cos(ang)); fd.addScaledVector(side, FP.on ? (side.x * sd > 0 ? 1 : -1) : side.y > 0 ? -1 : 1); B.hand(k, P, fd, pn, w, v2.set(-.55 * sd, -.8, -.35).clone()); B.curl(k, [1.0, 1.15, .75], w, 1); };
    /* phone hand: the back of the phone lies in her palm, lamp clear of the fingertips; raised, she holds it up to read and the beam drops to the floor */
    const upv = new V3(), cradle = (k, P, w) => { dir.lerp(v0.set(k ? .10 : -.10, -.42, .90), ss(0, 1, S.ph)).normalize(); const inn = k ? 1 : -1; upv.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize(); B.hand(k, P, upv.clone().multiplyScalar(.80).add(v0.set(inn * .60, 0, 0)), v1.copy(dir).negate().addScaledVector(X, inn * .12).normalize().clone(), w, v2.set(-inn * .5, -.85, -.25).clone()); B.curl(k, [.30, .62, .50], w, 1); };
    const sp0 = ctx.stroller && ctx.stroller.root.position; S.near = damp(S.near || 0, sp0 && sp0.distanceTo(B.pos) < 1.35 ? 1 : 0, 10, dt);
    if (S.light > .01) { const w = ss(0, 1, S.light), sh = R.mp[I.R_Arm], ch = R.mp[I.Spine2]; const P = new V3(ch.x - .19 + Math.sin(yy) * .14 - (FP.on ? .075 + .03 * run0 : 0), ch.y - .20 + pp * .16 - C * .02 + (FP.on ? .205 - .035 * run0 : S.near * .17), ch.z + .30 - S.near * .05 + (FP.on ? .15 + .03 * run0 : 0) + Math.cos(yy) * .06); // fist: torch lies across the palm, beam out of the thumb side
      if (S.ph > .01) { const hd = R.mp[I.Head]; P.lerp(v3.set(hd.x - (FP.on ? .04 : .03), hd.y - (FP.on ? .46 : .13), hd.z + (FP.on ? .34 : .33)), ss(0, 1, S.ph)); } cradle(1, P, w); }
    const lh = s.light && !ph && !s.pushing && freeR && sw < 0 && S.carry < .1 && !TK[s.act] ? 1 : 0; S.tl = damp(S.tl || 0, lh, 9, dt); if (S.tl > .01) { const ch = R.mp[I.Spine2]; cradle(0, new V3(ch.x + .19, ch.y - .10 + S.comfort * .12, ch.z + .26), ss(0, 1, S.tl) * (1 - ss(0, 1, S.wl))); } // she shifts the torch to her left hand to free the right
    /* reach and comfort */
    if (S.reach > .01) { const w = ss(0, 1, S.reach); let P = new V3(-.10, 1.22, .58); if (s.aim) { const q = B.w2m(s.aim); if (q.length() < 2.4 && q.z > .1) { const sh = R.mp[I.R_Arm].clone(); q.sub(sh); q.setLength(Math.min(q.length(), .60)); P = sh.add(q); } } B.hand(1, P, v0.set(.1, .12, 1).clone(), v1.set(.15, -1, 0).clone(), w, v2.set(-.6, -.8, -.2).clone(), new V3(R.arm[1].kn * 1.2, 0, 0)); B.curl(1, [.35, .5, .3], w, .4); }
    if (S.comfort > .01) { const w = ss(0, 1, S.comfort), P = v3.set(-.13, 1.10 + .012 * Math.sin(t * 2.4), .74 + .03 * Math.sin(t * 1.2)).clone(); B.hand(1, P, v0.set(.25, -.35, .9).clone(), v1.set(.1, -.9, -.35).clone(), w, v2.set(-.8, -.3, -.3).clone(), new V3(R.arm[1].kn * .9, 0, 0)); B.curl(1, [.25, .3, .2], w, .3); }
    /* one blow with the torch: up and back, down through the target at .18 s, recover */
    if (sw >= 0) { const sh = R.mp[I.R_Arm].clone(), up = new V3(sh.x - .16, sh.y + .26, sh.z - .02), hit = swT.clone().sub(sh); hit.setLength(Math.min(hit.length() - .10, .60)); hit.add(sh); if (FP.on) { const e = FP.e; up.set(e.x - .24, e.y - .06, e.z + .36); hit.copy(swT).sub(e).setLength(.74).add(e); if (hit.distanceTo(sh) > .62) hit.sub(sh).setLength(.62).add(sh); } const end = new V3(sh.x + .22, Math.max(.45, hit.y - .18), sh.z + .30), P = new V3(), rest = new V3(sh.x + .02, sh.y - .30, sh.z + .38);
      if (sw < .10) P.lerpVectors(rest, up, ss(0, .10, sw)); else if (sw < .18) { const u = ((sw - .10) / .08) ** 1.6; P.lerpVectors(up, hit, u); P.z += Math.sin(PI * u) * .10; } else if (sw < .27) P.lerpVectors(hit, end, ss(.18, .27, sw)); else P.lerpVectors(end, rest, ss(.27, .5, sw));
      const u = ss(.09, .18, sw) * (1 - ss(.30, .5, sw)), to = swT.clone().sub(P).normalize(); dir.set(.1, .95, -.1).lerp(to, ss(.10, .18, sw)).normalize(); if (sw > .27) dir.lerp(v1.set(0, -.1, 1), ss(.27, .5, sw)).normalize(); fist(1, P, ss(0, .06, sw) * (s.pushing || !s.light ? 1 - ss(.40, .5, sw) : 1)); S.tl = 0; }
    /* child on the left hip: forearm under the seat, hand spread on the far thigh */
    if (S.carry > .01) { const w = ss(0, 1, S.carry), pv = R.mp[0], q = HIP; B.hand(0, new V3(pv.x + q.x - .02, pv.y + q.y - .075, pv.z + q.z + .15), v0.set(-.55, .10, .80).clone(), v1.set(-.10, .95, -.25).clone(), w, v2.set(.75, -.55, -.55).clone(), new V3(R.arm[0].kn * .7, R.arm[0].ps * .02, 0)); B.curl(0, [.30, .42, .3], w, .5); }
    const env = 1 - ss(.86, 1, kA);
    if (s.act === 'open' && ctx.stroller) { const w = ss(0, 1, S.task) * ss(0, .24, kA) * (1 - ss(.50, .76, kA)), L = [0, 1].map(i => B.w2m(ctx.stroller.lip(i)).clone()).sort((a, b) => b.x - a.x); for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1; B.hand(k, L[k].add(v3.set(sd * .03, .008, 0)), v0.set(-sd * .12, .22, .95).clone(), v1.set(0, -.95, .25).clone(), w, v2.set(sd * .75, -.55, -.35).clone(), new V3(R.arm[k].kn * .95, R.arm[k].ps * .012, 0)); B.curl(k, [.55, .75, .5], w, .8); } }
    if (props) props.root.visible = false;
    if (meal) { const M0 = B.w2m(meal.at).clone(), g = meal.g, w = ss(0, 1, S.task) * ss(0, .16, kA) * env, away = M0.clone().multiplyScalar(-1).setY(0).normalize(), pocket = new V3(R.mp[0].x - .21, R.mp[0].y + .02, R.mp[0].z + .12), sip = meal.drink ? .010 * Math.sin(t * 7) * g : .006 * Math.sin(t * 5) * g;
      const ax = v3.copy(away).multiplyScalar(-1).add(v0.set(0, meal.drink ? -.62 - .12 * meal.bite : -.18, 0)).normalize().clone(), hold = meal.drink ? .088 : .030, C = M0.clone().addScaledVector(ax, -hold - .004 + sip), Pp = pocket.clone().lerp(C, g); Pp.y += Math.sin(PI * g) * .05; const axn = v0.set(0, .9, .35).lerp(ax, g).normalize().clone();
      if (meal.drink) { B.hand(1, Pp, v0.set(.62, -.12, .70).clone(), v1.set(.30, -.90, -.15).clone(), w, v2.set(-.7, -.6, -.35).clone()); B.curl(1, [.72, 1.0, .65], w, 1.5); } else { B.hand(1, Pp, axn.clone().add(v0.set(.16, .10, 0)), v1.set(.92, -.30, .1).clone(), w, v2.set(-.7, -.6, -.35).clone(), new V3(R.arm[1].kn * 1.66, R.arm[1].ps * .022, 0)); B.curl(1, [.48, .52, .30], w, .9); }
      // the other hand steadies the child's shoulder
      const sh = M0.clone().add(v0.set(.135, -.115, .03)); B.hand(0, sh, v0.set(-.25, -.30, .92).clone(), v1.set(-.35, -.9, .1).clone(), w * g, v2.set(.75, -.5, -.35).clone(), new V3(R.arm[0].kn * .9, 0, 0)); B.curl(0, [.3, .4, .25], w * g, .5);
      if (props && meal.on) { const o = meal.drink ? props.bottle : props.cookie; props.root.visible = true; props.bottle.visible = meal.drink; props.cookie.visible = !meal.drink; const a = R.arm[1], pg = meal.drink ? a.go : v4.set(a.kn * 1.66, a.ps * .022, 0); v0.copy(pg).applyQuaternion(R.mq[a.ha]).add(R.mp[a.ha]); o.position.copy(v0); if (meal.drink) { v1.copy(axn); const nn = v2.set(0, 0, 1).applyQuaternion(R.mq[a.ha]).multiplyScalar(a.zs); v1.lerp(nn.dot(axn) > 0 ? nn : nn.negate(), .25).normalize(); o.quaternion.setFromUnitVectors(Y, v1); } else o.quaternion.setFromUnitVectors(Y, v1.set(0, a.ps, 0).applyQuaternion(R.mq[a.ha])); o.scale.setScalar(ss(.05, .12, kA) * (1 - ss(.9, .97, kA)) * (meal.drink ? 1 : 1 - .32 * meal.bite) + 1e-4); } }
    if (S.sing > .01) { const w = ss(0, 1, S.sing), pv = R.mp[0], pat = .012 * Math.max(0, Math.sin(t * 3.5)); B.hand(1, new V3(pv.x + HIP.x + .055 + pat * .5, pv.y + HIP.y + .185, pv.z + HIP.z + .115 + pat), v0.set(.90, .30, -.10).clone(), v1.set(.10, -.15, -.95).clone(), w, v2.set(-.55, -.80, .25).clone(), new V3(R.arm[1].kn * .8, 0, 0)); B.curl(1, [.25, .3, .2], w, .4); }
    if (S.task > .01 && mv) { const q = B.w2m(mv.P), w = ss(0, 1, S.task) * (/unload|lift/.test(s.act) ? 1 : env), up = who => new V3(0, .17, .02); for (let k = 0; k < 2; k++) { const sd = k ? -1 : 1; if (mv.one && !k) continue; const T1 = q.clone().add(new V3(sd * .115, .17, -.01)); let d = v0.set(-sd * .25, -.25, .95).clone(), n = v1.set(-sd, -.05, .1).clone(); if (mv.busy) { T1.set(q.x + sd * (.035 + .03 * Math.sin(t * 9 + k * 2)), q.y + .13 + .02 * Math.sin(t * 13 + k), q.z + (q.z > 0 ? -.02 : 0) + .10); d.set(-sd * .7, -.3, .65); n.set(-sd * .3, -.7, .5); } B.hand(k, T1, d, n, w, v2.set(sd * .7, -.55, -.4).clone(), new V3(R.arm[k].kn * .9, 0, 0)); B.curl(k, mv.busy ? [.6 + .2 * Math.sin(t * 11 + k), .8, .5] : [.35, .45, .3], w, .6); } }
    if (S.haul > .01 && gl) { const w = ss(0, 1, S.haul); gl.updateWorldMatrix(true, false); gr.updateWorldMatrix(true, false); const A = B.w2m(v4.setFromMatrixPosition(gl.matrixWorld)).clone(), C = B.w2m(v4.setFromMatrixPosition(gr.matrixWorld)); A.lerp(C, .5); const sh = R.mp[I.R_Arm], d = A.clone().sub(sh).normalize(), ax = v0.copy(C).sub(A).normalize().clone(), n = new V3().crossVectors(ax, d).normalize(); if (n.z > 0) n.negate(); B.hand(1, A, d, n, w, v2.set(-.75, -.2, -.6).clone()); if (w > .5) B.curl(1, [1.10, 1.42, .92], w, 2); err[1] = Math.max(err[1], w > .99 ? v0.copy(R.arm[1].go).applyQuaternion(R.mq[I.R_Hand]).add(R.mp[I.R_Hand]).distanceTo(A) : 0); }
    /* torch object */
    if (torch.parent) { const gp = k => { const a = R.arm[k], g = (a.go ||= new V3(a.kn * .86, a.ps * .031, 0)); return g.clone().applyQuaternion(R.mq[a.ha]).add(R.mp[a.ha]); }; v0.copy(gp(1).lerp(gp(0), ss(.35, .65, S.tl || 0))); const w = sw >= 0 ? 1 : Math.max(S.light, S.tl || 0); if (w < .98) dir.lerp(v1.set(0, -1, .25), 1 - w).normalize(); // root space = model turned by pi
      if (sw >= 0) v0.addScaledVector(dir, TORCH.lens); else { upv.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize(); v0.addScaledVector(upv, .078).addScaledVector(dir, .035); } torch.position.set(-v0.x, v0.y, -v0.z); const dx = -dir.x, dz = -dir.z; torch.rotation.set(Math.asin(clamp(dir.y, -1, 1)), Math.atan2(-dx, -dz), 0, 'YXZ'); torch.visible = !s.pushing || S.wr < .3; if (torchMesh) { torchMesh.visible = sw < 0 && s.phone !== false && (S.ph > .1 || !s.pushing && !TK[s.act] && !/haul|sing/.test(s.act || '') && !!(s.light || S.light > .05)); torchMesh.screen.visible = S.ph > .1 && !s.flat; } if (ctx.club) ctx.club.visible = sw >= 0; Mm.torchInHand = sw >= 0 || !!(torchMesh && torchMesh.visible); if (ctx.stroller && ctx.stroller._tm) ctx.stroller._tm.visible = s.phone !== false && !(torchMesh && torchMesh.visible); }
    /* steady eye: the pose's own eye point, with step bob and sway mostly filtered out */
    { const h = I.LEye !== undefined ? v0.copy(R.mp[I.LEye]).add(R.mp[I.REye]).multiplyScalar(.5) : v0.copy(R.mp[I.Head]); v1.copy(h).sub(FP.m); if (FP.f || B.first) { FP.m.copy(h); FP.f = false; } else { FP.m.x += v1.x * (1 - Math.exp(-2.5 * dt)); FP.m.y += v1.y * (1 - Math.exp(-(3 + 5 * Math.abs(cr - S.crouch)) * dt)); FP.m.z += v1.z * (1 - Math.exp(-4 * dt)); } FP.e.copy(FP.m); FP.e.x += v1.x * .22; FP.e.y += v1.y * .30; FP.arm = S.push < .5; FP.k = Math.max(S.push * (1 + .45 * run0), (S.haul || 0) * 1.25, (S.carry || 0) * .8, (S.task || 0) * .5) * (1 - (S.swF = damp(S.swF || 0, sw >= 0 && sw < .42 ? 1 : 0, sw >= 0 && sw < .42 ? 40 : 9, dt))); }
    if (hang) hang(dt);
    R.write(); B.first = false;
  }
  const setFirstPerson = b => { FP.on = !!b; FP.u.value = b ? 1 : 0; }, 
    // pitch (rad, down negative): a head tips about the neck, so looking down carries the eyes forward and over the collar; level gaze sits back so both hands stay in frame
    eye = (o = new V3(), pitch = -.2) => { const d = ss(.42, 1.05, -pitch); FP.t.value = d < .8 && (FP.k || 0) > .15 ? (FP.arm ? .74 : .55) : 9; v0.copy(FP.e); v0.z += lerp(-.19 * (FP.k || 0) - .02, .17, d); v0.y += lerp(.02 * (FP.k || 0), -.035, d); return B.m2w(v0.clone(), o); };
  const reset = () => { FP.f = true; B.reset(); for (const k of ['acc', 'lean', 'turn', 'hy', 'hp', 'ay', 'ap']) { S[k].x = k === 'ap' ? -.08 : 0; S[k].v = 0; } S.sp = S.crouch = S.reach = S.comfort = S.ex = S.light = 0; S.wl = S.wr = S.push = 0; S.what = 'fwd'; S.fresh = true; };
  const Mm = { root: B.root, update, reset, torch, setFirstPerson, eye, _move: null, _feed: null, torchInHand: false, _sing: () => S.sing || 0, _fp: () => FP.on, onStep: c => B.onStep(c), _B: B, _S: S, _err: err }; return Mm;
}
const HIP = new V3(.205, .165, .035); // child's pelvis from hers
const TORCH = { lens: .11 };

/* ---------------- stroller and the two children ---------------- */
const MOODS = ['fuss', 'ask', 'up', 'whimper', 'cry', 'eat'];
function Kid(gltf, seat, who, ctx) {
  const R = new Rig(gltf), I = R.i, P = new Pose(), G = bank().c, g = new THREE.Group(); g.position.copy(seat); g.add(gltf.scene); gltf.scene.rotation.y = PI; const S = { t: who * 3.1, hy: { x: 0, v: 0 }, hp: { x: 0, v: 0 }, sx: { x: 0, v: 0 }, sz: { x: 0, v: 0 }, fear: 0, lt: 0, lk: [0, 0], w: [1, 0, 0], blink: 1 + who, br: who, m: Object.fromEntries(MOODS.map(k => [k, 0])) }, K = { mood: 'calm', eat: 0, at: null, mo: new V3() }, V = (x, y, z) => new V3(x, y, z);
  const hf = new V3(0, 0, 1).applyQuaternion(R.rmq[I.Head].clone().invert()), side = who ? -1 : 1; // boy sits on the right
  function update(dt, s, m, stand = 0) {
    S.t += dt; S.fear = damp(S.fear, s.kidsFear || 0, 2.5, dt); const f = S.fear, t = S.t; P.clear(); P.add(G.s_look, t, (1 - f) * .55); P.add(G.s_idle, t * .9 + 2, (1 - f) * .45); P.add(G.s_nerv, t, f); const w = P.w; R.set(P); P.w = w; const M = S.m; for (const k of MOODS) M[k] = damp(M[k], (K.eat ? 'eat' : K.mood) === k ? 1 : 0, 6, dt); const tm = t + who * .7, sob = Math.max(0, Math.sin(tm * 5.6)) ** 2, hitch = Math.max(0, Math.sin(tm * 2.3)) ** 6;
    R.lp[0].set(0, 0, 0); R.fk(); 
    const ax = spring(S.sx, clamp(-m.acc * .045, -.3, .3) + m.bob * .5, 9, .32, dt), az = spring(S.sz, clamp(m.yr * m.v * .10, -.28, .28), 8, .35, dt); const br = S.br += dt * (1.9 + f * 3.2);
    const bend = (a, x) => { R.rot(I.Spine, a, x * .4); R.rot(I.Spine1, a, x * .3); R.rot(I.Spine2, a, x * .3); };
    R.rot(I.Pelvis, X, -.10); bend(X, .10 + ax + f * .42 + Math.sin(br) * .018); bend(Z, az + side * f * .13); bend(Y, -side * f * .22); bend(X, M.fuss * .10 * Math.sin(tm * 3.1) + M.whimper * (.24 + .06 * hitch) - M.cry * (.10 - .12 * sob) + M.up * (.10 + .05 * Math.sin(tm * 5)) + M.ask * .10 + M.eat * .05); bend(Y, M.fuss * .32 * Math.sin(tm * 2.3)); bend(Z, M.fuss * .14 * Math.sin(tm * 2.9 + 1) + M.cry * .05 * Math.sin(tm * 4));
    // toddler legs: thighs flat on the pad, shins hang over the edge and swing a little
    for (const l of R.leg) { const sd = l.s === 'L' ? 1 : -1, kn = v0.set(sd * (.17 + .03 * who) - 0, .06 + f * .10 + M.fuss * .06 * Math.sin(tm * 7.5 + sd), 1).normalize().clone(); if (stand) kn.lerp(v0.set(sd * .06, -1, 0), stand).normalize(); R.aim(l.th, v1.copy(R.mp[l.ca]).sub(R.mp[l.th]).clone(), kn); const sw = .10 * Math.sin(t * 1.7 + sd) * (1 - f) + ax * .6 + (M.fuss * .55 + M.cry * .5 + M.up * .3) * Math.sin(tm * 7.5 + sd * 1.5); R.aim(l.ca, v1.copy(R.mp[l.fo]).sub(R.mp[l.ca]).clone(), v2.set(sd * .02, -1, .22 * (1 - stand) - f * .25 * (1 - stand) + sw * (1 - stand)).clone()); const q = R.rmq[l.fo].clone(); q.premultiply(q0.setFromAxisAngle(X, .25)); q.premultiply(q0.setFromAxisAngle(Y, sd * .12)); R.setM(l.fo, q); }
    // look: at what frightens them, at mum behind, at each other
    S.lt -= dt; if (S.lt < 0) { S.lt = rr(1, 3.2); const r = rnd(); S.lk = r < .3 ? [side * -.8, 0] : r < .5 ? [side * .9, .25] : [rr(-.6, .6), rr(-.15, .2)]; } let ly = S.lk; if (s.kidsLook && (f > .15 || rnd() < .02)) { v0.copy(s.kidsLook); g.worldToLocal(v0); const hd = R.mp[I.Head]; ly = [Math.atan2(-v0.x - hd.x, -v0.z - hd.z), clamp(Math.atan2(v0.y - hd.y, Math.hypot(v0.x, v0.z)), -.3, .4)]; if (Math.abs(ly[0]) > 1.5) ly = [side * -.5, -.35]; } if (f > .75) ly = [side * -.45, -.5];
    const need = M.ask + M.up + M.fuss * .4 + M.cry * .5 + M.eat; if (need > .3 && ctx.mother) { const mb = ctx.mother._B; if (K.eat && K.at) v0.copy(K.at); else mb.m2w(mb.rig.mp[mb.rig.i.Head], v0); g.worldToLocal(v0); const hd = R.mp[I.Head]; let y = Math.atan2(-v0.x - hd.x, -v0.z - hd.z), p = clamp(Math.atan2(v0.y - hd.y, Math.hypot(v0.x, v0.z)), -.3, .5); if (Math.abs(y) > 1.6) { y = side * -1.05; p = .3; } ly = [y, p]; }
    ly = [ly[0] * (1 - M.whimper) + M.fuss * .5 * Math.sin(tm * 4.1), lerp(ly[1], -.42, M.whimper) + M.cry * (.26 - .3 * sob) - M.eat * .02]; spring(S.hy, clamp(ly[0], -1.15, 1.15), 6 + f * 5, .8, dt); spring(S.hp, ly[1], 6, .9, dt); const h = v0.copy(hf).applyQuaternion(R.mq[I.Head]), dy = wrap(S.hy.x - Math.atan2(h.x, h.z)), dp = S.hp.x - Math.asin(clamp(h.y, -1, 1)); for (const [b, k] of [[I.Neck, .35], [I.Head, .65]]) { R.rot(b, Y, dy * k); R.rot(b, v1.set(-Math.cos(S.hy.x), 0, Math.sin(S.hy.x)).clone(), dp * k); R.rot(b, Z, (az * .8 + side * .10 * f + M.whimper * side * .14 + M.ask * side * -.12) * k); }
    if (I.MJaw !== undefined) { R.lq[I.MJaw].copy(R.r0[I.MJaw]); R.fkFrom(I.MJaw); const o = M.cry * (.20 + .18 * sob) + M.fuss * .10 * Math.max(0, Math.sin(tm * 3)) + M.whimper * .06 * hitch + M.ask * .10 * Math.max(0, Math.sin(tm * 3.2)) + M.eat * (.05 + .09 * Math.max(0, Math.sin(tm * 8))); if (o > .003) R.rot(I.MJaw, v1.set(1, 0, 0).applyQuaternion(q0.copy(R.mq[I.Head]).multiply(q1.copy(R.rmq[I.Head]).invert())).clone(), o); }
    const hq = R.mq[I.Head].clone().multiply(q1.copy(R.rmq[I.Head]).invert()), mo = K.mo.set(0, .024, .112).applyQuaternion(hq).add(R.mp[I.Head]), ey = new V3(-.034, .087, .100).applyQuaternion(hq).add(R.mp[I.Head]);
    // hands: in the lap, up to the chest when afraid
    const ch = R.mp[I.Spine2], pv = R.mp[0], sc = R.p0[I.L_Fore].length(); for (const a of R.arm) { const sd = a.s === 'L' ? 1 : -1; const lap = new V3(sd * sc * .42, pv.y + sc * .62, pv.z + sc * 1.05 + ax * .05), up = new V3(sd * sc * .22, ch.y - sc * .15, ch.z + sc * .92), T = lap.lerp(up, ss(.25, .8, f)); T.y += Math.sin(t * 1.3 + sd) * .004; const d = new V3(-sd * .55, lerp(-.25, .55, f), .75), n = new V3(-sd * .35, -.8, -.45 * f - .1), pole = new V3(sd * .8, -.7, -.3); let cu = .35 + .45 * f;
      { // gestures: big enough to read from three metres. T hand, d fingers, n palm, c curl
        const AL = a.a + a.b, sh = R.mp[a.up], hl = R.p0[a.fi[2][0]].x, main = sd < 0, w = (k, x, y, z, D, N, c) => { const q = M[k]; if (q < .002) return; T.lerp(v1.set(x, y, z), q); d.lerp(D, q); n.lerp(N, q); cu = lerp(cu, c, q); };
        w('fuss', sh.x + sd * (.10 + .04 * Math.sin(tm * 6 + sd)), sh.y - AL * .42 + .10 * Math.sin(tm * 6.3 + sd * 1.4), sh.z + AL * .62, V(-sd * .2, .25, .9), V(0, -1, .1), .5);
        const pk = .5 + .5 * Math.sin(tm * 3.2); if (main) { const back = lerp(.045, .13, pk * pk); w('ask', mo.x - .030 - back * .35, mo.y + .008 - (back - .045) * .8, mo.z + hl * .62 + back - .02, V(.42, .34, -.84), V(.3, -.8, -.5), .42); } else w('ask', sh.x + .05, sh.y - AL * .10, sh.z + AL * .80, V(-.1, .25, .95), V(-.1, .95, -.2), .15 + .55 * (1 - pk));
        w('up', sh.x + sd * .05 + sd * .015 * Math.sin(tm * 5), sh.y + AL * .74 + .02 * Math.sin(tm * 5 + sd), sh.z + AL * .46, V(sd * .12, .88, .45), V(-sd * .15, -.45, .88), .18 + .4 * (.5 + .5 * Math.sin(tm * 6)));
        if (main) w('whimper', ey.x - .006 + .008 * Math.sin(tm * 7), ey.y - .012 + .007 * Math.cos(tm * 7), ey.z + hl * .62, V(.55, .60, -.55), V(.1, -.55, -.8), 1.25); else w('whimper', pv.x + .02, pv.y + sc * .9, pv.z + sc * .95, V(-.8, .1, .5), V(0, -.6, -.7), .9);
        w('cry', sh.x + sd * .055, sh.y - AL * .20 + .07 * Math.sin(tm * 11 + (main ? 0 : PI)), sh.z + AL * .60, V(-sd * .25, .75, .55), V(-sd * .6, -.3, -.6), 1.35);
        w('eat', mo.x + sd * .052, mo.y - .062, mo.z + .035, V(-sd * .4, .75, .1), V(-sd * .8, .1, -.3), .7); if (M.up > .01) pole.lerp(v1.set(sd * .9, .1, -.2), M.up); if (M.ask + M.whimper > .01) pole.lerp(v1.set(sd * .9, -.6, .1), Math.min(1, M.ask + M.whimper)); }
      R.ik(a.up, a.fo, a.ha, T, pole); const px = d.normalize(), pn = n.addScaledVector(px, -n.dot(px)).normalize(); m0.makeBasis(px, pn.clone().multiplyScalar(a.ps), new V3().crossVectors(px, pn.clone().multiplyScalar(a.ps))); R.setM(a.ha, new Q4().setFromRotationMatrix(m0)); for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const i = a.fi[k][j]; if (i !== undefined) R.lq[i].copy(R.r0[i]).multiply(q0.setFromAxisAngle(Z, cu * a.ps * (k ? 1 : .4))); } }
    S.blink -= dt; if (S.blink < -.12) S.blink = rr(1.5, 4); const lid = S.blink < 0 ? Math.sin(PI * clamp(-S.blink / .12, 0, 1)) : 0; for (const e of ['LEyeBlinkTop', 'REyeBlinkTop']) if (I[e] !== undefined) R.lp[I[e]].copy(R.p0[I[e]]).x += -.006 * lid;
    R.write();
  }
  const wm = o => { gltf.scene.updateWorldMatrix(true, false); return o.applyMatrix4(gltf.scene.matrixWorld); };
  return Object.assign(K, { g, update, R, mouth: (o = new V3()) => wm(o.copy(K.mo)) });
}
function Stroller(gltf, girl, boy, torchMesh, ctx) {
  const root0 = new THREE.Group(), root = new THREE.Group(), ch = new THREE.Group(), N = {}; root0.add(root); root.add(ch); root0.rotation.order = 'YXZ'; /* root0: floor frame. root: tips back over the rear axle when hauled */  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.name) N[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  const put = (o, p) => { const w = o.matrixWorld.clone(); p.add(o); w.decompose(o.position, o.quaternion, o.scale); return o; };
  const wheels = [], casters = []; for (const s of ['l', 'r']) { const c = put(N['caster_f' + s], root); casters.push(c); const r = put(N['wheel_r' + s], root); wheels.push({ o: r, x: r.position.x, a: r.quaternion.clone() }, { o: N['wheel_f' + s], x: c.position.x, a: N['wheel_f' + s].quaternion.clone() }); }
  const hoods = [N.hood_l, N.hood_r].map(h => put(h, ch)); for (const n of ['frame', 'tub_l', 'tub_r', 'pad_l', 'pad_r', 'back_l', 'back_r', 'grip_l', 'grip_r', 'clamp']) if (N[n]) put(N[n], ch);
  const TB = 2.62, fold = (th, c) => th < TB ? TB - (TB - th) * c : th, lips = hoods.map(h => { let lip = null; h.updateWorldMatrix(true, true); const hi = h.matrixWorld.clone().invert(); h.traverse(o => { if (!o.isMesh) return; const L = hi.clone().multiply(o.matrixWorld), Li = L.clone().invert(), g = o.geometry = o.geometry.clone(), P = g.attributes.position, Nn = g.attributes.normal, mp = [], mn = [];
    for (const c of [.52, .17]) { const dp = new Float32Array(P.count * 3), dn = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v0.fromBufferAttribute(P, i).applyMatrix4(L); const th = Math.atan2(Math.max(0, v0.y), v0.z), r = Math.hypot(v0.y, v0.z); if (c > .5 && Math.abs(v0.x) < .04 && v0.y > .06 && (!lip || th < lip.th)) lip = { th, r, x: 0 }; const t2 = fold(th, c), rr2 = r * (1 + (1 - c) * .05 * Math.sin(th * 22) * ss(TB, TB - .3, th)); v1.set(v0.x * (1 + (1 - c) * .025), rr2 * Math.sin(t2) + Math.min(0, v0.y), rr2 * Math.cos(t2)).applyMatrix4(Li); dp[i * 3] = v1.x - P.getX(i); dp[i * 3 + 1] = v1.y - P.getY(i); dp[i * 3 + 2] = v1.z - P.getZ(i); v2.fromBufferAttribute(Nn, i); v1.copy(v2).applyAxisAngle(X, -(t2 - th)); dn[i * 3] = v1.x - v2.x; dn[i * 3 + 1] = v1.y - v2.y; dn[i * 3 + 2] = v1.z - v2.z; } mp.push(new THREE.BufferAttribute(dp, 3)); mn.push(new THREE.BufferAttribute(dn, 3)); }
    g.morphAttributes = { position: mp, normal: mn }; g.morphTargetsRelative = true; o.updateMorphTargets(); (h.mm ||= []).push(o); }); return lip; });
  const setOpen = k => { k = S.open = clamp(k, 0, 1); for (const h of hoods) for (const o of h.mm) { o.morphTargetInfluences[0] = k < .5 ? 2 * k : 2 - 2 * k; o.morphTargetInfluences[1] = k < .5 ? 0 : 2 * k - 1; } };
  const lipAt = (i, o = new V3()) => { const L = lips[i], k = S.open || 0, c = k < .5 ? lerp(1, .52, 2 * k) : lerp(.52, .17, 2 * k - 1), t = fold(L.th, c); return hoods[i].localToWorld(o.set(0, L.r * Math.sin(t), L.r * Math.cos(t))); };
  for (const c of casters) c.q0 = c.quaternion.clone(); for (const h of hoods) h.q0 = h.quaternion.clone();
  const kids = [Kid(girl, put(N.seat_l, ch).position, 0, ctx), Kid(boy, put(N.seat_r, ch).position, 1, ctx)]; kids.forEach(k => ch.add(k.g));
  const torch = new THREE.Object3D(); torch.name = 'torch'; torch.position.set(.468, 1.07, .56); torch.rotation.set(-.166, .03, 0, 'YXZ'); ch.add(torch); const tm = torchMesh && torchMesh.clone(); if (tm) torch.add(tm);
  const S = { roll: 0, cast: [0, 0], cv: [0, 0], y: { x: 0, v: 0 }, p: { x: 0, v: 0 }, r: { x: 0, v: 0 }, h: [{ x: 0, v: 0 }, { x: 0, v: 0 }], v: 0, acc: 0, t: 0, d: 0 }, WR = .0945, CZ = casters[0].position.z, AZ = .3525, BAR = N.grip_l.position.clone().setX(0);
  function update(dt, s) {
    dt = Math.min(dt, .1); S.t += dt; 
    // carried down steps ahead of her: only the rear wheels touch, and they drop from tread to tread
    let sag = 0; if (s.carried) { const gr = s.ground || (() => s.pos.y), sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), g = Math.max(gr(s.pos.x + sn * AZ, s.pos.z + cs * AZ), gr(s.pos.x + sn * (AZ + .07), s.pos.z + cs * (AZ + .07))); let ax = S.ax; if (!ax) ax = S.ax = { y: g, v: 0 }; if (ax.y > g + .004) { ax.v -= 7.5 * dt; ax.y = Math.max(g, ax.y + ax.v * dt); if (ax.y <= g) { S.y.v += clamp(ax.v, -2, 0) * .35; S.p.v += ax.v * .25; ax.v = 0; } } else { ax.y = damp(ax.y, g, 25, dt); ax.v = 0; } sag = ax.y - s.pos.y; } else S.ax = null;
    const wob = s.wob || 0; S.tip = damp(S.tip || 0, s.carried ? 1 : 0, 6, dt); S.tilt = S.tip * (.10 + .05 * Math.sin(S.t * 1.3) + wob * .10 * Math.sin(S.t * 5.1)); S.sag = s.carried ? sag : damp(S.sag || 0, 0, 10, dt);
    root0.position.copy(s.pos); root0.position.y += S.sag; root0.rotation.y = s.yaw; root0.rotation.x = (s.pitch || 0) * (1 - S.tip); root0.rotation.z = wob * S.tip * .16 * Math.sin(S.t * 3.7); root.rotation.x = S.tilt; root.position.set(0, WR - WR * Math.cos(S.tilt) + AZ * Math.sin(S.tilt), AZ - AZ * Math.cos(S.tilt) - WR * Math.sin(S.tilt)); const v = s.vel || 0, yr = s.yawRate || 0, a = dt > 0 ? clamp((v - S.v) / dt, -9, 9) : 0; S.v = v; S.acc = damp(S.acc, a, 12, dt); S.d += Math.abs(v) * dt; const bump = s.bump || 0;
    // rolling: each wheel by its own path speed. forward is -Z, so a wheel turns about -X
    for (const w of wheels) { w.r = (w.r || 0) + (v + yr * w.x) / WR * dt; q0.setFromAxisAngle(X, -w.r); w.o.quaternion.copy(q0).multiply(w.a); }
    // casters trail behind the direction their pivot is really moving in
    casters.forEach((c, i) => { const vx = yr * CZ, vz = -v - yr * c.position.x, sp = Math.hypot(vx, vz); if (sp > .03) { const to = Math.atan2(-vx, -vz); let d = wrap(to - S.cast[i]); S.cv[i] += (d * 60 * Math.min(1, sp) - S.cv[i] * 9) * dt; S.cast[i] = wrap(S.cast[i] + S.cv[i] * dt + d * (1 - Math.exp(-sp * dt / .045)) * .6); } else S.cv[i] *= Math.exp(-8 * dt); const sh = Math.sin(S.d * 31 + i * 2) * .035 * ss(1.6, 2.8, Math.abs(v)); c.quaternion.setFromAxisAngle(Y, S.cast[i] + sh).multiply(c.q0); });
    // frame flex: small rattle of the concrete joints, kicks on bumps, squat and dive
    const jr = (Math.sin(S.d * 14.3) + Math.sin(S.d * 23.7 + 1)) * .0006 * Math.min(2.5, Math.abs(v)); spring(S.y, -bump * .014 + jr, 38, .22, dt); spring(S.p, clamp(S.acc * .0045, -.03, .03) + bump * .02, 22, .25, dt); spring(S.r, clamp(-yr * v * .012, -.03, .03) + (s.lean || 0) * .04 + jr * .8, 20, .28, dt);
    ch.position.y = S.y.x; ch.rotation.set(S.p.x, 0, S.r.x); hoods.forEach((h, i) => { spring(S.h[i], -S.acc * .007 - bump * .05 + S.y.v * .05, 17 + i * 1.7, .13, dt); h.quaternion.setFromAxisAngle(X, clamp(S.h[i].x, -.09, .09)).multiply(h.q0); });
    { const e = ctx.mother && ctx.mother._feed; kids.forEach((k, i) => { k.eat = e && e.who === i ? 1 : 0; k.at = e ? e.at : null; }); }
    const m = { acc: S.acc, v, yr, bob: -S.y.v * .4 - bump * .12 }; for (const k of kids) k.update(dt, s, m, k.stand || 0); root0.updateMatrixWorld(true); const mv = ctx.mother && ctx.mother._move; kids.forEach((k, i) => { k.h0 ||= k.g.position.clone(); k.stand = mv && mv.from === 'seat' && mv.who === i && mv.one ? ss(.35, .95, mv.u) : 0; const e = mv && mv.from === 'seat' ? (mv.who === i ? mv : mv.also && mv.also.who === i ? mv.also : null) : null; if (e && k.g.visible) { v0.copy(e.P); ch.worldToLocal(v0); k.g.position.copy(v0); k.g.quaternion.setFromAxisAngle(Y, e.u * e.dy); k.g.updateMatrixWorld(true); } else { k.g.position.copy(k.h0); k.g.quaternion.identity(); } });
  }
  const reset = () => { for (const o of [S.y, S.p, S.r, ...S.h]) o.x = o.v = 0; S.v = S.acc = 0; S.cast = [0, 0]; S.cv = [0, 0]; };
  const setKids = o => { if (o.older !== undefined) kids[0].g.visible = !!o.older; if (o.younger !== undefined) kids[1].g.visible = !!o.younger; };
  const setMood = o => { if (o.older) kids[0].mood = o.older; if (o.younger) kids[1].mood = o.younger; };
  return { root: root0, update, reset, setKids, setMood, setOpen, lip: lipAt, mouth: i => kids[i].mouth(), seat: (i, o = new V3()) => { const k = kids[i]; return ch.localToWorld(o.copy(k.h0 || k.g.position)); }, gripL: N.grip_l, gripR: N.grip_r, torch, kids, chassis: ch, _tm: tm };
}

/* ---------------- the pig's head on the surgeon's neck (base game on the new map) ---------------- */
function PigHead(gltf, mon) {
  const B = mon._B, R = B.rig, I = R.i, K = .84, U = { value: 0 }, bones = {}, rest = {}; let mesh; gltf.scene.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) mesh = o; }); B.in.add(gltf.scene); gltf.scene.updateWorldMatrix(true, true); const inv = B.in.matrixWorld.clone().invert(); for (const n in bones) { const b = bones[n]; rest[n] = new V3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; }
  const m = mesh.material; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; m.metalnessMap = null; m.metalness = 0; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8;
  m.onBeforeCompile = s => { s.uniforms.uGlow = U; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    {float g=smoothstep(.14,.95,texture2D(roughnessMap,vRoughnessMapUv).r);totalEmissiveRadiance+=g*uGlow*mix(vec3(2.6,.17,.02),vec3(15.,4.2,.7),g*g*g*g);}`); }; m.customProgramCacheKey = () => 'pighead';
  // his own head, cap and mask stop existing; the stump of his neck stays inside the collar
  B.in.traverse(o => { if (!o.isSkinnedMesh || o === mesh) return; if (/x_mask/.test(o.material.name)) { o.visible = false; return; } if (!/x_head/.test(o.material.name)) return; const g = o.geometry.clone(), a = g.attributes, nm = o.skeleton.bones.map(b => b.name), ix = g.index.array, out = [], hw = i => { let w = 0; for (let k = 0; k < 4; k++) if (/Head|Eye|Jaw/.test(nm[a.skinIndex.getComponent(i, k)])) w += a.skinWeight.getComponent(i, k); return w; }; for (let i = 0; i < ix.length; i += 3) if (Math.max(hw(ix[i]), hw(ix[i + 1]), hw(ix[i + 2])) < .12) out.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(out); o.geometry = g; o.material = o.material.clone(); o.material.color.set('#5a2a28'); });
  const eyes = (mesh.userData.eyes || gltf.scene.userData.eyes || []).map(e => new V3(...e)), P = {}, Q = {}, S = {}; for (const n in bones) { P[n] = new V3(); Q[n] = new Q4(); S[n] = new V3(K, K, K); }
  const st = { jaw: { x: 0, v: 0 }, e: [{ x: 0, v: 0 }, { x: 0, v: 0 }], t: 0, y: 0, p: 0, glow: 0, fl: 0, saw: false, blink: 3 }, L0 = rest.H.clone().sub(rest.N0), NR = .84, M = new THREE.Matrix4(), hr = new Q4();
  function update(dt, s, W) {
    st.t += dt; const t = st.t, mode = s.mode || 'idle'; hr.copy(R.mq[I.Head]).multiply(q1.copy(R.rmq[I.Head]).invert()); const f = v0.set(0, 0, 1).applyQuaternion(hr), y = Math.atan2(f.x, f.z), p = Math.asin(clamp(f.y, -1, 1));
    const side = new V3(1, 0, 0).applyQuaternion(hr); const over = Math.max(0, -.42 - p) * .75; Q.H.setFromAxisAngle(side, .16 - .10 * (W.chase + W.catch) - over).multiply(hr); // snout a little down
    const br = Math.sin(t * (mode === 'chase' ? 5.2 : 1.7)), nk = R.mp[I.Neck], bk = v1.set(0, 0, 1).applyQuaternion(q0.copy(R.mq[I.Spine2]).multiply(q1.copy(R.rmq[I.Spine2]).invert())).clone(), up = v2.set(0, 1, 0).applyQuaternion(q0).clone(); const nq = R.mq[I.Neck].clone().multiply(q1.copy(R.rmq[I.Neck]).invert()), un = new V3(0, 1, 0).applyQuaternion(nq), bn = new V3(0, 0, 1).applyQuaternion(nq); P.N0.copy(nk).addScaledVector(un, -.035).addScaledVector(bn, .014); P.H.copy(R.mp[I.Head]).addScaledVector(v3.set(0, .035, -.015).applyQuaternion(hr), 1).addScaledVector(up, .012 + over * .05).addScaledVector(bk, .02 + over * .12);
    const d = P.H.clone().sub(P.N0), len = d.length(); d.divideScalar(len); const l0 = L0.clone().normalize(); const dd = d.clone(); d.lerp(un, .72).normalize(); Q.N0.setFromUnitVectors(l0, d); { const yb = Math.atan2(bk.x, bk.z), a = v3.set(0, -1, 0).applyQuaternion(Q.N0), cur = Math.atan2(a.x, a.z); if (Math.hypot(a.x, a.z) > .2) Q.N0.premultiply(q0.setFromAxisAngle(d, wrap(yb + wrap(y - yb) * .25 - cur) * clamp(d.y, 0, 1))); }
    Q.N1.copy(Q.N0).slerp(Q.H, .5); const k = len / (L0.length() * K); P.N1.copy(P.N0).addScaledVector(un, len * .52).lerp(v3.copy(P.N0).lerp(P.H, .5), .42); const br2 = 1 + .025 * br; S.N0.set(K * NR * br2, K * NR * br2, K * k); S.N1.set(K * .98 * br2, K * 1.0 * br2, K * lerp(1, k, .7));
    const child = (n, q) => { P[n].copy(rest[n]).sub(rest.H).multiplyScalar(K).applyQuaternion(Q.H).add(P.H); Q[n].copy(Q.H).multiply(q); };
    const open = .10 * W.idle + .08 * W.wander + .16 * W.search + .30 * W.stalk + .52 * W.chase + .66 * W.catch + .55 * (W.pound || 0) + .62 * (W.burst || 0) + (W.chase + (W.catch || 0) * .5) * .10 * Math.sin(t * 9) + .025 * br; spring(st.jaw, clamp(open, 0, .85), 13, .55, dt); child('Jaw', q0.setFromAxisAngle(X, Math.max(0, st.jaw.x)).clone());
    // ears hang on springs and get thrown about by the head
    const vy = clamp(wrap(y - st.y) / Math.max(dt, .004), -14, 14), vp = clamp((p - st.p) / Math.max(dt, .004), -14, 14); st.y = y; st.p = p; [['EL', 1], ['ER', -1]].forEach(([n, sd], i) => { const flick = Math.sin(t * .9 + i * 2.4) > .97 ? .35 * Math.sin(t * 38) : 0; spring(st.e[i], clamp(-vp * .05 + vy * sd * .045, -.7, .7) + flick, 15, .22, dt); child(n, q0.setFromEuler(EU2.set(-.62 - .30 * W.chase - st.e[i].x, 0, -sd * (.16 + st.e[i].x * .3))).clone()); });
    P.H.y += 0; const saw = !!s.look && /chase|stalk|catch|pound|burst/.test(mode); if (saw && !st.saw) st.fl = 1; st.saw = saw; st.fl = Math.max(0, st.fl - dt * .9); st.blink -= dt; if (st.blink < -.1) st.blink = rr(2, 6); const gl = clamp(.42 * W.idle + .42 * W.wander + .5 * W.search + .66 * W.stalk + .88 * (W.chase + W.catch + (W.burst || 0)) + .8 * (W.pound || 0) + .05 * Math.sin(t * 11) * Math.sin(t * 7.3) + st.fl * .5, 0, 1.3) * (st.blink < 0 && mode !== 'stalk' ? .1 : 1); st.glow = damp(st.glow, gl, 18, dt); U.value = st.glow; mon.eyeGlow = clamp(st.glow, 0, 1);
    B.root.updateWorldMatrix(true, false); B.in.updateWorldMatrix(false, false); for (const n in bones) bones[n].matrixWorld.multiplyMatrices(B.in.matrixWorld, M.compose(P[n], Q[n], S[n]));
  }
  const wp = e => v0.copy(e).sub(rest.H).multiplyScalar(K).applyQuaternion(Q.H).add(P.H).applyMatrix4(B.in.matrixWorld).clone();
  mon.eyes = () => eyes.map(wp); mon.face = (p = new V3(), d = new V3()) => { B.root.updateMatrixWorld(true); const e = mon.eyes(); p.copy(e[0]).add(e[1]).multiplyScalar(.5); d.set(0, 0, 1).applyQuaternion(Q.H).applyQuaternion(B.in.getWorldQuaternion(q0)).normalize(); p.addScaledVector(d, .06); p.y -= .02; return { p, d }; }; mon.headPos = (o = new V3()) => o.copy(P.H).applyMatrix4(B.in.matrixWorld); mon._pig = update; return { update };
}
const EU2 = new THREE.Euler();
/* ---------------- the surgeon ---------------- */
// Movement notes. She was a mother once: left alone she crouches and weeps into her hands. Everything else is what happens when that is interrupted.
// Her right leg is short (pelvis falls on that side, spine and shoulders lean the other way), her right arm long, her neck set off centre.
function Monster(gltf) {
  const B = new Body(gltf, ['mw_drunk', 'mw_bruised', 'mw_slow', 'fr_slow', 'fr_fast', 'fr_ext', 'fc', 'mi_drunk', 'mi_drunk2']), R = B.rig, I = R.i;
  const S = { yaw: 0, m: 'idle', w: { idle: 1, wander: 0, search: 0, stalk: 0, chase: 0, catch: 0, pound: 0, burst: 0 }, hy: { x: 0, v: 0 }, hp: { x: 0, v: 0 }, hr: { x: .3, v: 0 }, tw: 0, twy: 0, twr: 0, twT: 2, hT: 0, hU: 0, br: 0, ct: 0, fs: [], sob: { x: 0, v: 0 }, sobA: 0, sobT: 0, sobN: 0, rage: 0, rise: 1, vp: new V3(), go: 0, goT: 0, sd: [0, 0], sdT: 0, ck: 0, st: { x: 0, v: 0 }, vv: 0 }; for (let i = 0; i < 30; i++) S.fs.push(rr(1.1, 3.7), rr(0, 6));
  const hang = Hair(B); gltf.scene.traverse(o => { const m = o.material; if (o.isMesh && isHair(m) && m.normalMap) { m.onBeforeCompile = s => hairShader(s); m.customProgramCacheKey = () => 'hair'; } });
  const up = [I.Spine, I.Spine1, I.Spine2, I.Neck, I.Head, I.L_Clav, I.L_Arm, I.L_Fore, I.L_Hand, I.R_Clav, I.R_Arm, I.R_Fore, I.R_Hand], hq = up.map(() => new Q4()), sq = up.map(() => new Q4());
  const L = R.arm.map(a => a.a + a.b), ihd = R.rmq[I.Head].clone().invert(), fc0 = R.rmp[I.LEye].clone().add(R.rmp[I.REye]).multiplyScalar(.5).sub(R.rmp[I.Head]).add(new V3(0, -.03, .015)), none = new V3(0, 0, 0), jq = new Q4(), noise = (t, a) => Math.sin(t * 31.7 + a) * .5 + Math.sin(t * 47.3 + a * 2.1) * .32 + Math.sin(t * 71.9 + a * 3.7) * .18;
  // stop and go: the figure stands dead still while the simulation walks on, then covers the gap in one rush
  function lag(dt, s, mode) {
    const V = S.vp, dx = s.pos.x - V.x, dz = s.pos.z - V.z, d = Math.hypot(dx, dz); if (B.first || d > 2) { V.copy(s.pos); S.go = 0; S.goT = .2; S.vv = s.speed || 0; return; }
    V.y = s.pos.y; const v = Math.abs(s.speed || 0), sn = mode === 'search' || mode === 'wander'; S.goT -= dt; let f = 0;
    if (!sn) f = v + d * 9; else { const mx = mode === 'search' ? .85 : .42; if (S.go) { f = Math.max(v * (mode === 'search' ? 2.3 : 1.35), .7); if (d < .03 && S.goT < 0 || S.goT < -1.4) { S.go = 0; S.goT = mode === 'search' ? rr(.28, .75) : rnd() < .35 ? rr(.3, .45) : rr(.02, .1); } } else if (S.goT < 0 && d > .04 || d > mx) { S.go = 1; S.goT = mode === 'search' ? rr(.2, .4) : rr(.7, 1.6); } }
    S.vv = sn ? damp(S.vv, f, mode === 'search' ? 22 : 12, dt) : f; const q = Math.min(d, S.vv * dt); if (d > 1e-5) { V.x += dx / d * q; V.z += dz / d * q; } S.vr = dt > 0 ? q / dt : 0;
  }
  function update(dt, s) {
    dt = Math.min(dt, .1); B.time += dt; if (!(s.mode in S.w)) s = { ...s, mode: s.mode === 'behind' && !((s.speed || 0) > .1) ? 'stalk' : s.mode ? 'wander' : 'idle' }; const t = B.time, mode = s.mode, tw = clamp(s.twitch || 0, 0, 1); if (B.first) { S.yaw = s.yaw; S.rage = 0; }
    if (mode !== S.m) { if (mode === 'catch') S.ct = 0; if (mode === 'burst') S.bu = 0; if (mode === 'stalk') { S.rage = 0; S.rise = S.m === 'chase' ? 1 : 0; } if (mode === 'search') S.sdT = 0; S.m = mode; } S.bu = mode === 'burst' ? S.bu + dt : (S.bu ?? 9) + dt; const hit = clamp(s.hit || 0, 0, 1), late = S.bu < 1.9 ? 1 : 0; if (mode === 'catch') S.ct += dt; const fast = mode === 'chase' || mode === 'catch' || mode === 'pound' || mode === 'burst';
    lag(dt, s, mode); const v = B.first ? (s.speed || 0) : S.vr * ((s.speed || 0) < 0 ? -1 : 1), still = mode === 'search' && !S.go;
    const lg = fast ? 10 : still ? .4 : mode === 'search' ? 7 : 3.2; S.yaw += wrap(s.yaw - S.yaw) * (1 - Math.exp(-lg * dt)); if (Math.abs(wrap(s.yaw - S.yaw)) > 1.2) S.yaw = s.yaw - Math.sign(wrap(s.yaw - S.yaw)) * 1.2; B.dt = dt; B.place({ pos: S.vp, yaw: S.yaw, ground: s.ground });
    const W = S.w; let sum = 0; for (const k in W) { W[k] = B.first ? (k === mode ? 1 : 0) : damp(W[k], k === mode ? 1 : 0, fast ? 17 : mode === 'stalk' ? 3.2 : mode === 'idle' ? 3 : 7, dt); sum += W[k]; } for (const k in W) W[k] /= sum; const { idle, wander, search, stalk, chase, pound: pnd } = W;
    S.stair = damp(S.stair || 0, B.stairs(), 8, dt); const av = Math.abs(v), want = {}, wl = Math.max(.2, B.lastStride || 1.4), beat = av > 1.7 ? lerp(1.9, 2.35, ss(2, 4.4, av)) : .95; // strides a second: short quick steps, never a long run
    B.sk = lerp(av > 1.7 ? clamp(av / beat / wl, .38, 1) : clamp(av / beat / wl, .55, 1), clamp((av > 1.8 ? 1.2 : .6) / wl, .3, 1), S.stair); B.lope = .34 * chase * (1 - S.stair) + .22 * (wander + search);
    if (av > .08) { const r = ss(1.5, 2.1, av), m = ss(.05, .3, av), q = ss(2.2, 3.6, av); want.fr_slow = r * (1 - q) * m; want.fr_ext = r * q * .7 * m; want.fr_fast = r * q * .3 * m; want.mw_drunk = (1 - r) * m * (stalk > .5 ? .2 : .45); want.mw_bruised = (1 - r) * m * (stalk > .5 ? 0 : .55); want.mw_slow = (1 - r) * m * (stalk > .5 ? .8 : 0); want.mi_drunk2 = (1 - m) * (1 - idle); want.fc = (1 - m) * idle; } else { want.fc = idle > .02 ? idle : 0; want.mi_drunk2 = 1 - want.fc; }
    B.standRate = stalk > .5 ? .08 : .4; B.blend(want, v, dt, fast ? 16 : idle > .4 ? 4 : 9); R.set(B.P); B.cap(); const bst = W.burst + (mode !== 'burst' && late ? .6 * (1 - ss(1.15, 1.8, S.bu)) : 0), bk = ss(0, .35, S.bu) * (1 - ss(.7, 1.15, S.bu)), cat = W.catch * ss(0, .16, S.ct), mv = Math.min(1, av / .5);
    /* what drives her: sobs in uneven bursts, and rage that fills up while she stands and stares */
    S.sobT -= dt; if (S.sobT < 0) { if (S.sobN > 0) { S.sobN--; S.sobT = rr(.13, .24); S.sob.v += rr(.7, 1.25) * 9; } else { S.sobN = 2 + (rnd() * 7 | 0); S.sobT = rr(.5, 2.2); } } spring(S.sob, 0, 17, .42, dt); const sob = clamp(S.sob.x, -.5, 1), weep = idle + wander * .28;
    if (mode === 'stalk') { S.rage = Math.min(1, S.rage + dt / 2.1); S.rise = Math.min(1, S.rise + dt / 1.5); } else if (mode !== 'chase') S.rage = damp(S.rage, 0, 3, dt); const rg = S.rage * S.rage * stalk, rise = lerp(1, Math.floor(S.rise * 5 + ss(.35, .75, S.rise * 5 % 1)) / 5, stalk), sunk = stalk * (1 - rise), sh = rg * noise(t, 0);
    /* the short leg: she falls onto it, and hangs off it when she stands */
    const load = spring(S.st, av > .1 ? B.con[1] - B.con[0] : idle > .5 ? 0 : .75, av > 1.7 ? 26 : 13, .75, dt), gm = 1 - idle, roll = -(.11 + .13 * clamp(load, -.6, 1)) * gm * (1 - .35 * chase), fall = gm * Math.max(0, load) * (.045 * mv + .012) * (1 + .5 * chase);
    R.lp[0].y -= (search * .13 + wander * .07 + chase * .19 + sunk * .30 + cat * .05) * R.hip + fall; if (chase > .02) R.lp[0].y += chase * mv * .035 * Math.max(0, -load);
    R.lp[0].y -= (bst * bk * .16 + (late && S.bu > .9 ? .10 * Math.sin(PI * clamp((S.bu - .9) / .9, 0, 1)) : 0)) * R.hip; R.lp[0].z += pnd * hit * .10 + cat * .22 - search * .12 - chase * .10 - idle * .02 + idle * .025 * Math.sin(t * 1.15); R.lp[0].x -= gm * .03 * clamp(load, -.3, 1); R.fk();
    R.rot(I.Pelvis, X, search * .26 + chase * .54 + cat * .2 + wander * .12 + sunk * .3 + idle * .04 * Math.sin(t * 1.15)); R.rot(I.Pelvis, Z, -roll); R.rot(I.Pelvis, Y, gm * .10 * clamp(load, -1, 1) * mv);
    const br = S.br += dt * (fast ? 6.5 : mode === 'stalk' ? .9 : 1.7), breath = Math.max(0, Math.sin(br)) ** 2;
    B.bend(X, idle * (.30 + .05 * Math.sin(t * 1.15) + sob * .10) + wander * (.52 + sob * .04) + search * .52 + stalk * .10 + sunk * .75 + chase * .58 + cat * .62 + pnd * (.10 + .26 * hit * hit) + bst * (.35 + .55 * bk) + breath * .02, [.25, .30, .45]);
    { const k = 1 - .35 * chase - .3 * cat; R.rot(I.Spine, Z, roll * .9 + .08 * k); R.rot(I.Spine1, Z, roll * .9 - .06 * k); R.rot(I.Spine1, Y, .16 * k); R.rot(I.Spine2, Z, -.15 * k + sh * .03); R.rot(I.Spine2, Y, .14 * k + chase * mv * .22 * Math.sin(B.ph * 2 * PI)); }
    B.feet(dt, { speed: v, kind: av > 2 ? 'run' : 'walk', stepAt: .2, drag: [0, 0], splay: [.10 * gm, (.42 - .12 * chase) * gm], toe: [0, lerp(.86, .52 - .12 * chase, mv) * gm], maxOff: av > 2 ? .34 : .4 });
    /* head first: the hands need to know where the face is */
    let ly = 0, lp = -.75, k = 0; const hd = R.mp[I.Head]; if (s.look) { B.w2m(s.look, v0); ly = Math.atan2(v0.x - hd.x, v0.z - hd.z); lp = Math.atan2(v0.y - hd.y, Math.hypot(v0.x - hd.x, v0.z - hd.z)); k = 1 - idle * (mode === 'idle' ? 1 : 0); if (Math.abs(ly) > 2.4) k = 0; } const lost = 1 - k;
    S.sdT -= dt; if (S.sdT < 0) { if (mode === 'search') { S.sd = still || rnd() < .6 ? [rr(-1.35, 1.35), rr(-.30, .28)] : [rr(-.4, .4), -.1]; S.sdT = rr(.28, .95); } else { S.sd = [rr(-.35, .35), -.9]; S.sdT = rr(.9, 2.6); } }
    const hy = clamp(ly, -1.9, 1.9) * k + lost * (search * S.sd[0] + wander * S.sd[0]), hp = lerp(-1.12 * idle - .95 * wander + S.sd[1] * search - .2 * stalk - .1 * chase, lp - .06, k), hr = .10 * idle + .42 * wander + (search ? .42 * Math.sign(S.sd[0]) * search : 0) + .60 * stalk * rise + .22 * chase + .32 * cat + .3 * pnd + .1 * W.burst;
    S.twT -= dt * (.4 + tw * 3 + wander + search * .5); if (S.twT < 0) { S.twT = rr(.6, 3.0); S.tw = rr(.05, .10); S.twy = rr(-.6, .6); S.twr = rr(-.6, .6); S.dbl = rnd() < .5; } if (S.tw > 0) { S.tw -= dt; if (S.tw <= 0 && S.dbl) { S.dbl = false; S.tw = .06; S.twy *= -.8; S.twr *= -.6; } } const on = S.tw > 0 ? (.35 + .65 * tw) * (1 - .9 * (chase + cat)) * (1 - .8 * idle) : 0;
    S.snT = (S.snT ?? 0) - dt; if (S.snT < 0 || B.first) { S.gy = hy; S.gp = hp; S.snT = fast ? 0 : mode === 'search' ? .03 : rr(.3, 1.1); } if (Math.abs(S.gy - hy) > .55) S.gy = hy; if (idle > .5 || cat > .1) { S.gy = hy; S.gp = hp; } spring(S.hy, S.gy, fast ? 34 : search > .5 ? 40 : 24, .78, dt); spring(S.hp, S.gp, fast ? 30 : 24, .8, dt); spring(S.hr, hr, fast ? 12 : 6, .8, dt); if (B.first) { S.hy.x = hy; S.hp.x = hp; S.hr.x = hr; }
    R.rot(I.Neck, Z, .34 - .14 * chase); R.rot(I.Neck, X, .55 * idle + .5 * wander + .10 * search + .34 * stalk * rise + .16 * chase + .1 * cat); // the neck leaves the shoulders crooked, the head hangs from it
    B.look(S.hy.x + S.twy * on + rg * .16 * noise(t, 1), S.hp.x + rg * .10 * noise(t, 2) + sob * weep * .07, 0, 1, .34);
    { // whatever spine and neck did, the tilt of the head is the one asked for
      jq.copy(R.mq[I.Head]).multiply(ihd); const f = v3.set(0, 0, 1).applyQuaternion(jq).clone(), u = v4.set(0, 1, 0).applyQuaternion(jq).clone(), h = Math.hypot(f.x, f.z); if (h > .12) { const r0 = new V3(f.z / h, 0, -f.x / h), u0 = new V3().crossVectors(f, r0), cur = Math.atan2(-u.dot(r0), u.dot(u0)), da = wrap(S.hr.x + S.twr * on + rg * .20 * noise(t, 3) + cat * .03 * noise(t, 4) - cur) * ss(.12, .4, h); R.rot(I.Neck, f, da * .3); R.rot(I.Head, f, da * .7); } }
    if (I.MJaw !== undefined) { const jw = .10 * wander + (.10 + .16 * Math.max(0, sob)) * idle + .05 * search + rg * .12 + .30 * chase + .46 * cat + .4 * (pnd + W.burst) + .03 * noise(t, 6) * (chase + cat); jq.copy(R.mq[I.Head]).multiply(ihd); R.lq[I.MJaw].copy(R.r0[I.MJaw]); R.fkFrom(I.MJaw); R.rot(I.MJaw, v2.set(1, 0, 0).applyQuaternion(jq).clone(), jw); }
    /* arms */
    const fq = jq.copy(R.mq[I.Head]).multiply(ihd), F = fc0.clone().applyQuaternion(fq).add(R.mp[I.Head]), ff = new V3(0, 0, 1).applyQuaternion(fq), fu = new V3(0, 1, 0).applyQuaternion(fq), fr = new V3(1, 0, 0).applyQuaternion(fq); S.ck += dt * (mode === 'chase' ? lerp(1.5, 1.9, ss(2.4, 4.4, av)) : 2.3);
    for (let k = 0; k < 2; k++) {
      const a = R.arm[k], sd = k ? -1 : 1, sb = sob * weep; R.rot(a.cl, Z, sd * (.16 * sb + (k ? .10 : -.16) * (1 - idle) * (1 - .4 * chase) + rg * .05 * noise(t, 7 + k))); R.rot(a.cl, Y, -sd * (.10 + .24 * idle + (k ? .05 : .22) * (1 - idle) + .12 * chase)); const sh = R.mp[a.up].clone();
      const sw = Math.sin(B.ph * 2 * PI + (k ? 0 : PI)) * Math.min(1, av), hang = (x, z, y) => new V3(sh.x + sd * x, sh.y - y * L[k], sh.z + z), hl = a.kn * 2.25;
      // rake: reach out, hang there shaking, tear down and in
      const u = (S.ck + k * .5) % 1, out = ss(0, .26, u) * (1 - ss(.56, .74, u)), tear = ss(.50, .70, u) * (1 - ss(.84, 1, u)), rk = new V3(sd * lerp(lerp(.20, .26, out), -.02, tear), L[k] * (lerp(-.34, .10, out) - .22 * tear), L[k] * (lerp(.36, .93, out) - .06 * tear)).add(sh); rk.y += .02 * noise(t, k * 5) * out;
      const up = fu.clone().addScaledVector(ff, -.10).addScaledVector(fr, -sd * .22).normalize(), cover = F.clone().addScaledVector(ff, .030 + k * .012).addScaledVector(fr, sd * .052).addScaledVector(up, -a.kn * (k ? .86 : .95)), hold = !k;
      const A = { idle: cover, wander: hold ? cover : hang(.10, .10 + sw * .14, .97), search: still ? hang(k ? .16 : .12, .30, .80) : hang(.18, .26 + sw * .16, .84), stalk: hang(.07, .02 + sunk * .3, .985), chase: rk, catch: new V3(sd * lerp(.50, .33 - .05 * tear, ss(.05, .4, S.ct)), sh.y + lerp(-.30, k ? .02 : -.05, ss(0, .3, S.ct)) - .16 * tear, sh.z + L[k] * lerp(.45, lerp(.62, .84, out), ss(0, .25, S.ct))) };
      { const h2 = k ? hit : hit * hit, back = 1 - ss(.05, .55, hit), cl = (1 - hit) * (k ? out : 1 - out); A.pound = new V3(sd * (.27 + .02 * back), sh.y + lerp(-.02, k ? .50 : .38, back) - .30 * (1 - h2) * (1 - back) - .16 * cl, sh.z + L[k] * lerp(.72, k ? .22 : .30, back)); A.burst = rk.clone().lerp(new V3(sd * .12, sh.y + .16, sh.z + L[k] * .55), bk); }
      const T = new V3(), d = new V3(), n = new V3(), pole = new V3(); for (const m in A) T.addScaledVector(A[m], W[m]);
      const at = k ? idle : idle + wander, kk = Math.min(1, chase + cat + pnd + W.burst), lo = Math.max(0, 1 - at - kk);
      d.set(-sd * .08, -1, .12 + .25 * search).multiplyScalar(lo).addScaledVector(up, at).add(v0.set(-sd * (.12 + .3 * tear), lerp(.10, -.75, tear) + cat * .45 + pnd * .5, .95).multiplyScalar(kk)).normalize();
      n.set(-sd * .8, -.1, -.45).multiplyScalar(lo).addScaledVector(ff, -at).add(v0.set(-sd * .35, -.92, -.1 + cat * .7 + pnd * .5).multiplyScalar(kk)).normalize();
      if (lo > .3) T.y = Math.max(T.y, (S.gnd = B.ground ? B.ground(B.pos.x, B.pos.z) - B.pos.y : 0) + hl * Math.max(.2, -d.y) + .02);
      pole.set(sd * .55, -.15, -.85).multiplyScalar(lo).add(v0.set(sd * .55, -1, .15).multiplyScalar(at)).add(v0.set(sd * .95, .35, -.35).multiplyScalar(kk)); B.hand(k, T, d, n, lerp(.94, 1, kk + at), pole.normalize(), none);
    }
    /* held frames: the upper body is sampled and frozen, then jumps to now */
    S.hT -= dt; const rate = fast ? 0 : mode === 'stalk' ? .1 : mode === 'idle' ? .15 : 1.3; if (S.hT <= 0 || B.first) { up.forEach((b, i) => { sq[i].copy(hq[i]); hq[i].copy(R.lq[b]); }); S.hU = 0; S.hT = rnd() < .25 * rate + tw * .15 * rate ? rr(.12, .30) : (fast || mode === 'idle' || mode === 'stalk' ? 0 : rr(.03, .07)); } S.hU = Math.min(1, S.hU + dt / .045); if (!B.first) { up.forEach((b, i) => R.lq[b].copy(q0.slerpQuaternions(sq[i], hq[i], S.hU))); R.fk(); }
    /* fingers: hooked, and never quite at rest */
    for (let k = 0; k < 2; k++) { const o = k * 15, at = k ? idle : idle + wander, op = chase + cat + pnd + W.burst, tr = rg * .5; B.curl(k, [.24 - op * .22 - at * .05, .34 + op * .22 - at * .14, .30 + op * .28 - at * .1], 1, .3, (f, j) => { const w = S.fs[(o + f * 3 + j) * 2 % 60], p = S.fs[((o + f * 3 + j) * 2 + 1) % 60], x = Math.sin(t * w * (1 + tw * 2 + op) * 1.7 + p + f * .9); return (.26 * x * Math.abs(x) * (1 - .75 * at) + (Math.sin(t * w * .7 + p) > .965 ? .4 : 0) * (1 - at)) * (1 - .4 * op) + tr * noise(t, f * 2.3 + j + k * 7) - (f - 2) * (j ? 0 : .05); }); }
    if (I.LEye !== undefined) for (const e of ['LEye', 'REye']) R.lq[I[e]].copy(R.r0[I[e]]);
    if (hang) hang(dt);
    R.write(); if (Mo._pig) Mo._pig(dt, s, W); B.first = false;
  }
  const reset = () => { B.reset(); for (const k of ['hy', 'hp', 'hr', 'sob', 'st']) S[k].v = 0; S.tw = 0; S.ct = 0; S.hT = 0; S.rage = 0; };
  // catch camera: point between the eyes and the direction the face points (world). Put the lens at p + d * .4 looking at p.
  const face = (p = new V3(), d = new V3()) => { B.root.updateMatrixWorld(true); const h = R.b[I.Head]; R.b[I.LEye].getWorldPosition(p); p.add(R.b[I.REye].getWorldPosition(v0)).multiplyScalar(.5); h.getWorldQuaternion(q0); d.copy(B.hf).applyQuaternion(q0).normalize(); p.y -= .03; return { p, d }; };
  const Mo = { root: B.root, update, reset, face, onStep: c => B.onStep(c), _B: B, _S: S, headPos: o => { B.root.updateMatrixWorld(true); return R.b[I.Head].getWorldPosition(o || new V3()); } , eyeGlow: 0, eyes: () => [] }; return Mo;
}

/* long hair on four two-link chains: hangs from the head, falls to true down, lies on shoulders and chest. All numbers in metres, points kept in the world. */
const WET = { g: 9.8, drag: 8, home: 0, stickB: 3, stickF: 2, upB: .05, upF0: -.62, upF1: -.55, bias: 1, biasB: 1, twist: .6 }, DRY = { g: 9.8, drag: 6.5, home: 95, stickB: 5, stickF: 3, upB: .08, upF0: -.35, upF1: -.25, bias: .45, biasB: 1.5, twist: .35 }; // home: how hard styled hair wants its shape back (1/s2)
function Hair(B, K = WET, solids) {
  const R = B.rig, I = R.i; if (I.HrFL0 === undefined) return null; const rq = R.rmq, rp = R.rmp, hd = I.Head, S2 = I.Spine2, NS = 6;
  const seg = (b, a, c, r) => ({ b, r, la: a.clone().sub(rp[b]).applyQuaternion(rq[b].clone().invert()), lc: c.clone().sub(rp[b]).applyQuaternion(rq[b].clone().invert()), a: new V3(), d: new V3(), l: a.distanceToSquared(c) }), at = (p, x, y, z) => new V3(x, p.y + y, p.z + z), s2 = rp[S2], s1 = rp[I.Spine1], nk = rp[I.Neck], sa = rp[I.L_Arm], sb = rp[I.R_Arm];
  const body = solids ? solids(seg, at) : [seg(I.Neck, at(nk, 0, -.06, 0), rp[hd].clone(), .055), seg(hd, at(rp[hd], 0, .03, .025), at(rp[hd], 0, .15, .02), .088), seg(S2, sb.clone().lerp(sa, .1), sa.clone().lerp(sb, .1), .075), seg(S2, at(s2, -.085, .02, .02), at(s2, .085, .02, .02), .125), seg(I.Spine1, at(s1, -.08, .02, .02), at(s1, .08, .02, .02), .125)];
  const near = (s, p, o) => { const t = clamp(o.copy(p).sub(s.a).dot(s.d) / (s.l || 1), 0, 1); o.copy(s.a).addScaledVector(s.d, t); return o.sub(p).negate(); };
  for (const s of body) { s.a.copy(s.la).applyQuaternion(rq[s.b]).add(rp[s.b]); s.d.copy(s.lc).applyQuaternion(rq[s.b]).add(rp[s.b]).sub(s.a); }
  const C = ['FL', 'FR', 'BL', 'BR'].map(n => { const a = I[`Hr${n}0`], b = I[`Hr${n}1`], tip = new V3().fromArray(R.b[b].userData.tip).add(rp[b]), pt = [rp[b].clone(), tip].map((p, i) => ({ x: new V3(), o: new V3(), l: i ? tip.distanceTo(rp[b]) : rp[b].distanceTo(rp[a]), t: p.clone().sub(s2).applyQuaternion(rq[S2].clone().invert()), w: new V3(), hm: p.clone().sub(rp[hd]).applyQuaternion(rq[hd].clone().invert()), hw: new V3(), r: body.map(s => Math.min(near(s, p, v0).length(), s.r + (i ? (n[0] === 'B' ? .024 : .034) : .042))) })); return { a, b, pt, back: n[0] === 'B', d0: rp[b].clone().sub(rp[a]), d1: tip.clone().sub(rp[b]), pv: new V3(), po: new V3(), pn: new V3() }; });
  const ihd = rq[hd].clone().invert(), is2 = rq[S2].clone().invert(), hq = new Q4(), tq = new Q4(), yq = new Q4(), iq = new Q4(), qa = new Q4(), qb = new Q4(), fw = new V3(), bw = new V3(), d = new V3(), e = new V3();
  return dt => {
    yq.setFromAxisAngle(Y, B.yaw + PI); iq.copy(yq).invert(); hq.copy(R.mq[hd]).multiply(ihd); tq.copy(R.mq[S2]).multiply(is2); fw.set(0, 0, 1).applyQuaternion(tq).applyQuaternion(yq); bw.set(-fw.x, 0, -fw.z); if (fw.y > 0) fw.y = 0; const first = B.first || C[0].pv.distanceToSquared(B.m2w(R.mp[C[0].a], v0)) > 1;
    for (const s of body) { B.m2w(v0.copy(s.la).applyQuaternion(R.mq[s.b]).add(R.mp[s.b]), s.a); B.m2w(v0.copy(s.lc).applyQuaternion(R.mq[s.b]).add(R.mp[s.b]), s.d).sub(s.a); }
    const n = first ? 90 : Math.max(1, Math.ceil(dt / .012)), h = first ? .012 : Math.max(dt, 1e-4) / n;
    for (const c of C) {
      B.m2w(R.mp[c.a], c.pn); for (const p of c.pt) B.m2w(v0.copy(p.t).applyQuaternion(R.mq[S2]).add(R.mp[S2]), p.w);
      if (first) { c.po.copy(c.pn); for (const p of c.pt) { p.x.copy(p.w); p.o.copy(p.w); } } else c.po.copy(c.pv);
      if (K.home) for (const p of c.pt) { B.m2w(v0.copy(p.hm).applyQuaternion(R.mq[hd]).add(R.mp[hd]), p.hw); } const drag = Math.exp(-K.drag * h), stick = 1 - Math.exp(-(c.back ? K.stickB : K.stickF) * h);
      for (let k = 1; k <= n; k++) {
        c.pv.lerpVectors(c.po, c.pn, k / n);
        for (const p of c.pt) { d.copy(p.x).sub(p.o).multiplyScalar(drag); if (d.lengthSq() > .0036) d.setLength(.06); p.o.copy(p.x); p.x.add(d); p.x.y -= K.g * h * h; if (K.home) p.x.addScaledVector(d.copy(p.hw).sub(p.x), Math.min(.3, K.home * h * h)); }
        for (let it = 0; it < 2; it++) for (let j = 0; j < 2; j++) { const p = c.pt[j], q = j ? c.pt[0].x : c.pv; d.copy(p.x).sub(q); d.normalize(); const up = c.back ? K.upB : j ? K.upF1 : K.upF0; if (d.y > up) { const g = Math.sqrt((1 - up * up) / Math.max(1e-6, 1 - d.y * d.y)); d.set(d.x * g, up, d.z * g); } p.x.copy(q).addScaledVector(d, p.l); // wet hair is heavy: never flung up
          for (let s = 0; s < body.length; s++) { near(body[s], p.x, d); const m = d.length(), r = p.r[s]; if (m < r) { d.multiplyScalar(1 / (m || 1)); if (s > 1) d.addScaledVector(c.back ? bw : fw, c.back ? .9 * K.biasB : .5 * K.bias).normalize(); p.x.addScaledVector(d, r - m); // front hair is always pushed to the front of a shoulder, back hair to the back
            if (!it) p.x.lerp(p.w, stick); } } }
      }
      // two directions -> two rotations, without twist of their own: the upper link takes its twist from the head, the lower mostly from the chest
      d.copy(c.pt[0].x).sub(c.pv).applyQuaternion(iq).normalize(); e.copy(c.d0).normalize().applyQuaternion(hq); qa.setFromUnitVectors(e, d).multiply(hq); R.setM(c.a, qa);
      d.copy(c.pt[1].x).sub(c.pt[0].x).applyQuaternion(iq).normalize(); qb.slerpQuaternions(qa, tq, K.twist); e.copy(c.d1).normalize().applyQuaternion(qb); qa.setFromUnitVectors(e, d).multiply(qb); R.setM(c.b, qa);
    }
  };
}

/* ---------------- the children out of their seats: standing, or on her hip ---------------- */
function copy(g) { const a = [], b = [], out = g.scene.clone(true); g.scene.traverse(o => a.push(o)); out.traverse(o => b.push(o)); const m = new Map(a.map((o, i) => [o, b[i]])); a.forEach((o, i) => { if (o.isSkinnedMesh) { b[i].bind(new THREE.Skeleton(o.skeleton.bones.map(x => m.get(x)), o.skeleton.boneInverses.map(x => x.clone())), o.bindMatrix); } }); out.position.set(0, 0, 0); out.rotation.set(0, 0, 0); return { scene: out }; }
function FreeKid(gltf, who, ctx) {
  const B = new Body(gltf, ['fi', 'fi_look', 'fi_nerv']), R = B.rig, I = R.i, S = { t: who * 2, held: 0, hy: { x: 0, v: 0 }, hp: { x: 0, v: 0 }, fear: 0, br: 0, lt: 0, lk: [0, 0], blink: 1 }, P = new Pose(), C = bank().c, M = new THREE.Matrix4(), sc = R.p0[I.L_Fore].length();
  const put = (a, T, d, n, pole) => { R.ik(a.up, a.fo, a.ha, T, pole); const px = d.clone().normalize(), pn = n.clone().addScaledVector(px, -n.dot(px)).normalize(); m0.makeBasis(px, pn.clone().multiplyScalar(a.ps), new V3().crossVectors(px, pn.clone().multiplyScalar(a.ps))); R.setM(a.ha, new Q4().setFromRotationMatrix(m0)); for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const i = a.fi[k][j]; if (i !== undefined) R.lq[i].copy(R.r0[i]).multiply(q0.setFromAxisAngle(Z, .55 * a.ps * (k ? 1 : .4))); } };
  function update(dt, s) {
    dt = Math.min(dt, .1); S.t += dt; const t = S.t, f = S.fear = damp(S.fear, s.fear || 0, 3, dt), held = s.pose === 'hip' || s.pose === 'arm', mum = ctx.mother._B, br = S.br += dt * (1.9 + f * 3.4); if (held !== S.wasHeld) { B.reset(); S.wasHeld = held; } const first = B.first;
    if (!held) {
      B.dt = dt; B.place(s); B.standRate = 1.1 + f * .5; B.blend({ fi: 1 - f, fi_nerv: f * .8, fi_look: f * .2 }, 0, dt, 4); R.set(B.P); B.cap(); R.lp[0].y -= f * .05 * R.hip; R.fk(); B.bend(X, .06 + f * .24 + Math.sin(br) * .02); B.feet(dt, { stepAt: .06 });
      for (const a of R.arm) { const sd = a.s === 'L' ? 1 : -1, ch = R.mp[I.Spine2], w = ss(.25, .8, f); if (w > .01) { const T = R.mp[a.ha].clone().lerp(new V3(sd * sc * .2, ch.y - sc * .05, ch.z + sc * .95), w); put(a, T, v0.set(-sd * .5, .8, .5).clone(), v1.set(-sd * .5, -.2, -.8).clone(), v2.set(sd * .8, -.8, -.2).clone()); } }
    } else {
      // sits astride her left hip, chest to her side, arms round her neck
      const MR = mum.rig, mi = MR.i, q = HIP, big = who ? 0 : 1, pv = MR.mp[0], fp = ctx.mother._fp() ? 1 : 0, T = new V3(pv.x + q.x + big * .035 + fp * (1 - big) * .035, pv.y + q.y - big * .055 - fp * (.055 - big * .035), pv.z + q.z + big * .02 + fp * .05); const mv = ctx.mother._move; let turn = 0, stand = 0; if (mv && mv.who === who && mv.from !== 'seat') { mum.w2m(mv.P, T); turn = mv.from === 'floor' ? -(1 - ss(.1, .9, mv.u)) * 1.92 : mv.u * (mv.turn ?? 1.22); if (mv.from === 'floor') stand = 1 - ss(.05, .7, mv.u); } B.yaw = mum.yaw; B.first = false; B.root.position.copy(mum.pos); B.root.rotation.y = mum.yaw; P.clear(); P.add(C.s_idle, t * .8, 1); R.set(P);
      const face = -1.22 + turn, fq = new Q4().setFromAxisAngle(Y, face); R.lp[0].copy(T); R.lp[0].y += .006 * Math.sin(mum.ph * 4 * PI) * Math.min(1, mum.move * 1.5); R.fk(); { const cur = v0.set(0, 0, 1).applyQuaternion(q0.copy(R.mq[0]).multiply(q1.copy(R.rmq[0]).invert())), y0 = Math.atan2(cur.x, cur.z); R.rot(0, Y, face - y0); }
      const fw = v3.set(Math.sin(face), 0, Math.cos(face)).clone(), rt = new V3(-fw.z, 0, fw.x), sideAx = new V3(Math.cos(face), 0, -Math.sin(face)); R.rot(I.Spine, sideAx, .16 + f * .10); R.rot(I.Spine2, sideAx, .10 + Math.sin(br) * .02);
      for (const l of R.leg) { const sd = l.s === 'L' ? 1 : -1, out = sideAx.clone().multiplyScalar(sd); const K = fw.clone().multiplyScalar(.80).addScaledVector(out, .72).add(v0.set(0, -.10, 0)).normalize(); R.aim(l.th, v1.copy(R.mp[l.ca]).sub(R.mp[l.th]).clone(), K.clone()); if (stand > .01) { K.lerp(v0.set(0, -1, 0), stand).normalize(); R.aim(l.th, v1.copy(R.mp[l.ca]).sub(R.mp[l.th]).clone(), K.clone()); } const D = fw.clone().multiplyScalar(.42 * (1 - stand) + .05 * Math.sin(t * 2 + sd)).addScaledVector(out, -.05).add(v0.set(0, -1, 0)).normalize(); R.aim(l.ca, v1.copy(R.mp[l.fo]).sub(R.mp[l.ca]).clone(), D.clone()); }
      const away = mv && mv.who === who && mv.from === 'hip' ? mv.u : 0, sg = ctx.mother._sing(), nk = MR.mp[mi.Neck].clone().lerp(v0.set(T.x + Math.sin(face) * .24, T.y + .22, T.z + Math.cos(face) * .24).clone(), away), sL = MR.mp[mi.L_Arm]; for (const a of R.arm) { const sd = a.s === 'L' ? 1 : -1, Tn = sd > 0 ? new V3(nk.x + .07, nk.y - .15, nk.z + .10) : new V3(nk.x + .03, nk.y - .06, nk.z - .07); put(a, Tn, new V3(-.95, .15, sd > 0 ? -.1 : .25), new V3(0, -.2, sd > 0 ? -1 : 1), v2.set(.4, -.8, sd * .6).clone()); }
    }
    // face: toward the noise, into her shoulder when it is bad
    S.lt -= dt; if (S.lt < 0) { S.lt = rr(.9, 2.8); S.lk = [rr(-.8, .8), rr(-.1, .2)]; } let base = held ? -1.22 : 0, ly = S.lk[0] + base, lp = S.lk[1]; if (s.look && (f > .1 || !held)) { const y = held ? mum : B; y.w2m(s.look, v0); const h = R.mp[I.Head]; ly = Math.atan2(v0.x - h.x, v0.z - h.z); lp = clamp(Math.atan2(v0.y - h.y, Math.hypot(v0.x - h.x, v0.z - h.z)), -.4, .5); let d = wrap(ly - base); if (Math.abs(d) > 1.35) d = Math.sign(d) * 1.2; ly = base + d; } if (held && f > .75) { ly = base + .15; lp = -.45; } const sing = held ? ctx.mother._sing() : 0; if (sing > .3) { ly = base - .55; lp = -.12; } spring(S.hy, wrap(ly - base), 6 + f * 6, .8, dt); spring(S.hp, lp, 6, .9, dt); if (first) { S.hy.x = wrap(ly - base); S.hp.x = lp; }
    B.look(base + S.hy.x, S.hp.x, held ? .10 + .34 * sing : .05 * f, 1); S.blink -= dt; if (S.blink < -.12) S.blink = rr(1.5, 4); const lid = S.blink < 0 ? Math.sin(PI * clamp(-S.blink / .12, 0, 1)) : 0; for (const e of ['LEyeBlinkTop', 'REyeBlinkTop']) if (I[e] !== undefined) R.lp[I[e]].copy(R.p0[I[e]]).x += -.006 * lid;
    R.write(); B.first = false;
  }
  return { root: B.root, update, reset: () => B.reset(), get visible() { return B.root.visible; }, set visible(v) { B.root.visible = v; }, _B: B };
}

/* ---------------- factory ---------------- */
let phoneMat = null, _pt = null; const phoneTex = () => { if (_pt) return _pt; const c = document.createElement('canvas'); c.width = 128; c.height = 280; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 280); g.addColorStop(0, '#23344f'); g.addColorStop(.6, '#7d6a80'); g.addColorStop(1, '#14181f'); x.fillStyle = g; x.fillRect(0, 0, 128, 280); x.fillStyle = '#fff'; x.fillRect(34, 52, 60, 22); for (let i = 0; i < 3; i++) x.fillRect(18 + i * 34, 236, 24, 24); _pt = new THREE.CanvasTexture(c); _pt.colorSpace = THREE.SRGBColorSpace; return _pt; };
export async function makeActors(scene) {
  const [mo, st, gi, bo, xx] = await Promise.all(['mother', 'stroller', 'girl', 'boy', 'monster'].map(n => glb(`mdl/act_${n}.glb`))); const ctx = {}; let torchMesh = null, props = null; if (has('mdl/act_props.glb')) { const g = (await glb('mdl/act_props.glb')).scene; props = { root: g, cookie: g.getObjectByName('cookie'), bottle: g.getObjectByName('bottle') }; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }
  st.scene.updateMatrixWorld(true); const T = st.scene.getObjectByName('torchbody'); if (T) { torchMesh = new THREE.Group(); T.removeFromParent(); T.position.set(0, 0, 0); T.rotation.set(0, 0, 0); torchMesh.add(T); T.traverse(o => { o.name = 'torchbody'; o.castShadow = false; o.receiveShadow = true; }); }
  ctx.club = torchMesh; { const g = (await glb('mdl/act_phone.glb')).scene, mk = () => { const o = new THREE.Group(), p = g.clone(true); p.position.set(0, -.125, .03); p.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.material = phoneMat ||= Object.assign(m.material.clone(), { roughness: .42, metalness: .1 }); m.material.color.setScalar(.35); } }); const s = new THREE.Mesh(new THREE.PlaneGeometry(.0605, .1335), new THREE.MeshBasicMaterial({ map: phoneTex(), color: '#c8d4e6' })); s.position.set(0, .0735, .0062); p.add(s); o.add(p); o.screen = s; return o; }; torchMesh = mk(); ctx.drop = mk(); const d = ctx.drop; d.children[0].position.set(0, -.0735, 0); d.children[0].rotation.set(0, 0, 0); d.rotation.set(-Math.PI / 2, 0, .5); d.visible = false; d.ring = k => { d.screen.material.color.set(k ? '#ffe9b0' : '#39424f').multiplyScalar(k ? 3 : 1); }; }
  for (const g of [mo, gi, bo, xx, st]) g.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 4; });
  { // the children's hair runs on the mother's hair program (her first-person switch stays off for them)
    const off = { value: 0 }, far = { value: 9 }; for (const g of [gi, bo]) g.scene.traverse(o => { const m = o.material; if (o.isMesh && isHair(m) && m.normalMap && !m.userData.fp) { m.userData.fp = 1; m.onBeforeCompile = s => mumPatch(m, s, off, far); m.customProgramCacheKey = () => 'mumfph'; } }); }
  const stroller = ctx.stroller = Stroller(st, gi, bo, torchMesh, ctx), mother = ctx.mother = Mother(mo, torchMesh, ctx, props), monster = Monster(xx); ctx.monster = monster; if ((typeof GAME_MODE === 'undefined' || GAME_MODE === 'base') && has('mdl/act_monster_head.glb')) PigHead(await glb('mdl/act_monster_head.glb'), monster); scene.add(mother.root, stroller.root, monster.root);
  const kids = { older: FreeKid(copy(gi), 0, ctx), younger: FreeKid(copy(bo), 1, ctx) }; for (const k in kids) { kids[k].root.visible = false; scene.add(kids[k].root); }
  scene.add(ctx.drop); return { mother, stroller, monster, kids, drop: ctx.drop };
}
