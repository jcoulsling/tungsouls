// Lighting director's file. Baked per-lamp lightmaps + probe volume, mixed live; one real torch; one roaming shadow lamp.
// Units: irradiance in three.js convention (outgoing = E*albedo/PI). See notes/lighting.md.
import * as THREE from 'three';
import { has, buf } from './assets.js';
import { MATS } from './mats.js'; import { inCampus as inC0 } from './campus.js';
import { makePost } from './post.js'; import { honest, unpackOnCard } from './straight.js';
import { makeFx, makeGlass, makeEyes } from './fx.js'; import { makeWeather } from './weather.js';
const inCampus = (x, z) => x > 55 || inC0(x, z); // the south side of the Quad lies further down than the rest
const exitX = MAP => MAP.exit.x ?? MAP.size.x, exitS = MAP => MAP.exit.s || 1, drop = MAP => MAP.drop ?? .62;
const V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ lamps as data, shared by the baker and the runtime
// the rooms that are not garage: white lobby and lift cars, the dark room, the study. Tubes first, so lamp i stays fixture i.
function roomLamps(MAP, L, X) {
  const H = MAP.h, E = MAP.exit, K = MAP.dark, F = MAP.lift, Q = MAP.study, R = E.rise, es = exitS(MAP), n = L.length;
  const w = L.reduce((a, b) => Math.hypot(b.p[0] - F.x, b.p[2] - F.z) < Math.hypot(a.p[0] - F.x, a.p[2] - F.z) ? b : a); w.white = 1;
  if (K) for (const k of [.27, .73]) L.push({ kind: 'tube', i: L.length, s: 'dark', zone: 'dark', p: [(K.x0 + K.x1) / 2, H - drop(MAP), K.z0 + (K.z1 - K.z0) * k], ax: [1, 0, 0], len: 1.86 });
  L.push({ kind: 'tube', i: L.length, s: 'study', zone: 'study', p: [X(Q.u0 + (Q.u1 - Q.u0) * .62), R + Q.h - .2, E.z + Q.v1 * .24], ax: [1, 0, 0], len: 1.86 });
  L.rooms = L.length - n;
  L.push({ kind: 'nightin', p: [X(Q.u1 - .4), R + 1.1, E.z], ax: [0, 0, 1], len: MAP.stairs.w - .2, w: 1.9, n: [-es, -.12, 0], up: 1, I: 9 });
  for (const [c, x, y, z] of [['down', F.x, 0, F.z], ['up', X(F.up.u), R, E.z + F.up.v]]) for (const o of [0, 1]) L.push({ kind: 'cab', car: c, open: o ? (c === 'down' ? 2 : 3) : 0, p: [x + F.depth / 2, y + 2.04, z], ax: [1, 0, 0], len: .9, w: .5, n: [0, -1, 0], I: 9 });
}
export function lampDefs(MAP, level) {
  const H = MAP.h, L = MAP.lights.map((l, i) => ({ kind: 'tube', i, s: l.s, zone: l.zone, p: [l.x, H - drop(MAP), l.z], ax: l.r ? [0, 0, 1] : [1, 0, 0], len: 1.86 }));
  const E = MAP.exit, S = MAP.stairs, X = u => exitX(MAP) + exitS(MAP) * u; if (!S) L.push({ kind: 'exit', p: [X(E.ramp * .55), H + 1.5, E.z], ax: [0, 0, 1], len: E.w, w: E.ramp * .6, n: [-.55 * exitS(MAP), -.83, 0], I: 300 });
  else { if (MAP.study) roomLamps(MAP, L, X); else for (const kind of ['lobby', 'exit']) L.push({ kind, p: [X(15), E.rise + 2.35, E.z], ax: [0, 0, 1], len: 2.2, w: 1.6, n: [0, -1, 0], I: 34 });
    const t = level?.stairs; if (t) { for (const l of t.lamps) L.push({ kind: 'street', p: [l.pos.x, l.pos.y - .12, l.pos.z], ax: [0, 0, 1], len: .35, w: .35, n: [0, -1, 0], I: 75 });
      if (t.bus) { const b = new THREE.Box3().setFromObject(t.bus.root), f = exitS(MAP) < 0 ? b.max.x + .12 : b.min.x - .12; L.push({ kind: 'bus', p: [f, 1.75, (b.min.z + b.max.z) / 2], ax: [0, 0, 1], len: (b.max.z - b.min.z) * .8, w: .8, n: [-exitS(MAP), -.25, 0], up: 1, I: 46 }, { kind: 'busdoor', p: [f - exitS(MAP) * .12, 1.3, t.bus.pos.z], ax: [0, 0, 1], len: .9, w: 1.8, n: [-exitS(MAP), -.45, 0], up: 1, I: 34 }); }
      if (t.shelter) L.push({ kind: 'shelter', p: [t.shelter.x, 1.5, t.shelter.z], ax: [0, 0, 1], len: 1.1, w: 1.5, n: [-exitS(MAP), 0, 0], up: 1, I: 9 }); } }
  for (const p of MAP.props) { const f = [Math.sin(p.r || 0), 0, Math.cos(p.r || 0)];
    if (p.m === 'vending') L.push({ kind: 'vending', p: [p.x + f[0] * .5, 1.15, p.z + f[2] * .5], ax: [f[2], 0, -f[0]], len: .7, w: 1.1, n: f, up: 1, I: 5 });
    if (p.m === 'exitsign') L.push({ kind: 'sign', p: [p.x + f[0] * .12, Math.min(2.36, H - .33), p.z + f[2] * .12], ax: [f[2], 0, -f[0]], len: .5, w: .2, n: f, up: 1, I: .6 }); }
  return L;
}
// architecture and lamps must match the bake exactly; moved cars and props only leave a stale soft shadow, so they warn instead of throwing the bake away
export function mapSig(MAP, soft) { const s = JSON.stringify(soft ? [MAP.fences, MAP.cars.map(c => [c.kind, c.x, c.z, c.yaw]), MAP.props, MAP.pipes] : [MAP.size, MAP.h, MAP.beam, MAP.exit, MAP.colSize, MAP.columns, MAP.walls, MAP.lintels, ...(MAP.slabs ? [] : [MAP.bays]), ...(MAP.study ? [MAP.dark, MAP.lift, MAP.study] : []), lampDefs(MAP).map(l => [l.kind, l.p, l.ax, l.s])]); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
export function probeGrid(MAP) { const S = MAP.stairs, x0 = Math.min(-MAP.size.x, S ? exitX(MAP) + exitS(MAP) * S.end : 0) + .3, x1 = Math.max(MAP.size.x, S ? exitX(MAP) + exitS(MAP) * S.end : 0) - .3, nx = Math.round((x1 - x0 + .6) / 1.5) + 1, nz = Math.round(MAP.size.z * 2 / 1.5) + 1; return { nx, ny: S ? 5 : 3, nz, x0, z0: -MAP.size.z + .3, dx: (x1 - x0) / (nx - 1), dz: (MAP.size.z * 2 - .6) / (nz - 1), y0: .3, dy: S ? 1 : 1.05 }; }

// ------------------------------------------------------------------ lightmap atlas: every flat face of the architecture becomes one chart. Deterministic, so baker and game agree.
const LMX = /^(st_(tunnel|steps|cheeks|facade|walk|road|curb|study|studyceil|studyfloor)|dk_back)$/, LMN = ['floor', 'ceiling', 'walls', 'columns', 'stops', 'ramp', 'rampwalls'];
export function buildAtlas(level, MAP, D = MAP.lmDensity || (MAP.slabs ? 9.5 : 14)) {
  const slab = (x, z, m = 0) => MAP.slabs ? MAP.slabs.findIndex(q => x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m) : Math.abs(x) < MAP.size.x && Math.abs(z) < MAP.size.z ? 0 : -1, EX = exitX(MAP), es = exitS(MAP), names = [...LMN.filter(n => !MAP.slabs || n !== 'stops'), ...Object.keys(level.meshes).filter(n => /^(st_(tunnel|steps|cheeks|facade|walk|road|curb|study|studyceil|studyfloor)|dk_back)$/.test(n))], inWall = o => MAP.slabs && MAP.walls.some(w => o.x > w.x0 && o.x < w.x1 && o.z > w.z0 && o.z < w.z1 && o.y < MAP.h);
  const X = MAP.size.x, Z = MAP.size.z, H = MAP.h, E = MAP.exit, charts = [], q = v => Math.round(v * 500);
  for (const n of names) {
    const me = level.meshes[n]; if (!me) continue; let g = me.geometry; if (g.index) g = me.geometry = g.toNonIndexed();
    const P = g.attributes.position, T = P.count / 3, par = Array.from({ length: T }, (_, i) => i), find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, seen = new Map(), N = [], a = new V3, b = new V3, c = new V3;
    for (let t = 0; t < T; t++) { a.fromBufferAttribute(P, t * 3); b.fromBufferAttribute(P, t * 3 + 1).sub(a); c.fromBufferAttribute(P, t * 3 + 2).sub(a); const nn = b.cross(c).normalize().clone(); N.push(nn);
      const ramp = n === 'ramp', sl = n === 'floor' && MAP.slabs ? 's' + slab((P.getX(t * 3) + P.getX(t * 3 + 1) + P.getX(t * 3 + 2)) / 3, (P.getZ(t * 3) + P.getZ(t * 3 + 1) + P.getZ(t * 3 + 2)) / 3, 1.3) : '', nk = ramp ? 'r' : sl + q(nn.x) + ',' + q(nn.y) + ',' + q(nn.z); for (let k = 0; k < 3; k++) { const i = t * 3 + k, key = q(P.getX(i)) + ',' + q(P.getY(i)) + ',' + q(P.getZ(i)) + '|' + nk; const o = seen.get(key); if (o === undefined) seen.set(key, t); else par[find(t)] = find(o); } }
    const groups = new Map(); for (let t = 0; t < T; t++) { const r = find(t); (groups.get(r) || groups.set(r, []).get(r)).push(t); }
    for (const ts of groups.values()) {
      const nn = new V3; ts.forEach(t => nn.add(N[t])); nn.normalize(); const U = Math.abs(nn.y) > .7 ? new V3(1, 0, 0) : new V3(-nn.z, 0, nn.x).normalize(), W = new V3().crossVectors(nn, U).normalize(); if (Math.abs(nn.y) > .7) W.set(0, 0, 1); else W.set(0, 1, 0);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; const ce = new V3; for (const t of ts) for (let k = 0; k < 3; k++) { a.fromBufferAttribute(P, t * 3 + k); const u = a.dot(U), v = a.dot(W); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); ce.add(a); } ce.multiplyScalar(1 / (ts.length * 3));
      const o = ce.clone().addScaledVector(nn, .06), mid = (a, b) => { const q = o.clone(); q.addScaledVector(U, (a - .5) * (u1 - u0)); q.addScaledVector(W, (b - .5) * (v1 - v0)); return !inWall(q); }, st = LMX.test(n), inG = slab(o.x, o.z) >= 0 && o.y > -.01 && o.y < H && (n === 'floor' || n === 'ceiling' || mid(.5, .5) || mid(.1, .3) || mid(.9, .3) || mid(.1, .9) || mid(.9, .9) || mid(.3, .5) || mid(.7, .5)), eu = es * (o.x - EX), inR = st || eu >= -.05 && eu < E.ramp + .3 && Math.abs(o.z - E.z) < E.w / 2 + .31 && o.y > -.01 && o.y < H + 1.6;
      a.fromBufferAttribute(P, ts[0] * 3); const small = Math.max(u1 - u0, v1 - v0) < 3.2 && n !== 'stops';
      charts.push({ n, me, ts, nn, U, W, u0, v0, su: u1 - u0, sv: v1 - v0, d: a.dot(nn), on: inG || inR, den: /^st_(road|facade)$/.test(n) ? D * .75 : small ? D * (n === 'stops' || MAP.slabs && n !== 'columns' ? 1.3 : 1.7) : D, flat: n !== 'ramp' });
    }
  }
  const pad = 2, on = charts.filter(c => c.on), W = MAP.slabs ? 2048 : Math.ceil(4 * X * D) + 4 * pad + 8; on.forEach(c => { let w = Math.max(3, Math.ceil(c.su * c.den)), h = Math.max(3, Math.ceil(c.sv * c.den)); c.rot = h > w ? 1 : 0; c.w = c.rot ? h : w; c.h = c.rot ? w : h; });
  on.sort((a, b) => b.h - a.h || b.w - a.w || a.u0 - b.u0 || a.v0 - b.v0 || a.d - b.d);
  let x = 4, y = 4, row = 0; const shelves = []; for (const c of on) { let s = shelves.find(s => s.h >= c.h + pad * 2 && s.x + c.w + pad * 2 <= W && s.h < (c.h + pad * 2) * 1.6 + 3); if (!s) { s = { y, x: 4, h: c.h + pad * 2 }; y += s.h; shelves.push(s); } c.x = s.x + pad; c.y = s.y + pad; s.x += c.w + pad * 2; }
  const Hh = Math.ceil((y + 2) / 4) * 4, u = new Map();
  for (const c of charts) { let arr = u.get(c.me); if (!arr) u.set(c.me, arr = new Float32Array(c.me.geometry.attributes.position.count * 2)); const P = c.me.geometry.attributes.position, a = new V3; for (const t of c.ts) for (let k = 0; k < 3; k++) { const i = t * 3 + k; if (!c.on) { arr[i * 2] = 1 / W; arr[i * 2 + 1] = 1 / Hh; continue; } a.fromBufferAttribute(P, i); const [s, r] = chartUV(c, a); arr[i * 2] = s / W; arr[i * 2 + 1] = r / Hh; } }
  for (const [m, a] of u) m.geometry.setAttribute('uv1', new THREE.BufferAttribute(a, 2));
  return { w: W, h: Hh, charts, on };
}
function chartUV(c, p) { let s = (p.dot(c.U) - c.u0) / c.su, t = (p.dot(c.W) - c.v0) / c.sv; if (c.rot) [s, t] = [t, s]; return [c.x + .5 + s * (c.w - 1), c.y + .5 + t * (c.h - 1)]; }
function hangLamps(level, MAP, lamps, PAL) { // same strip light as the garage, hung where the rooms need one
  const V = PAL.level, src = level.fixtures[0], y0 = src.housing.position.y - src.pos.y; for (const l of lamps) { if (l.white) l.lv = V.white; if (l.kind !== 'tube' || l.i < MAP.lights.length) continue; l.lv = l.s === 'dark' ? V.dark : V.study;
    const h = src.housing.clone(true), g = new THREE.Group(), t = src.tubes[0].clone(); h.position.set(l.p[0], l.p[1] + y0, l.p[2]); h.rotation.set(0, 0, 0); g.position.set(...l.p); g.add(t); level.root.add(h, g); level.fixtures.push({ id: l.i, pos: new V3(...l.p), rot: 0, len: 1.9, zone: l.zone, state: l.s === 'dark' ? 'dead' : 'on', tubes: [t], tube: t, group: g, housing: h }); }
}
function openDoorway(level, MAP) { // the shutter model carries a solid back panel right across the opening: no light would ever come in. Drop those faces, keep frame and curtain.
  const E = MAP.exit; level.shutter.root.updateMatrixWorld(true); level.shutter.root.traverse(o => { if (!o.isMesh || level.shutter.curtain && (o === level.shutter.curtain || o.parent === level.shutter.curtain)) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, keep = [], p = [new V3, new V3, new V3], n = new V3; let cut = 0;
    for (let t = 0; t < P.count; t += 3) { p.forEach((q, k) => q.fromBufferAttribute(P, t + k).applyMatrix4(o.matrixWorld)); n.copy(p[1]).sub(p[0]).cross(p[2].clone().sub(p[0])); const area = n.length() / 2, y = (p[0].y + p[1].y + p[2].y) / 3; if (area > E.w * E.h * .3 && Math.abs(n.x) > area * 1.8 && y < Math.max(E.h, 2.05)) { cut++; continue; } keep.push(t, t + 1, t + 2); }
    if (cut) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], b = new a.array.constructor(keep.length * a.itemSize); keep.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) b[i * a.itemSize + c] = a.array[v * a.itemSize + c]; }); h.setAttribute(k, new THREE.BufferAttribute(b, a.itemSize, a.normalized)); } o.geometry = h; } });
}
function adoptDecals(root, atlas) { // paint quads lying on a post or wall borrow the light of the face beneath them
  const out = new Set, a = new V3, b = new V3, c = new V3, m = new V3; root.traverse(o => { if (!o.isMesh || !o.material.polygonOffset || !o.material.transparent) return; const g = o.geometry.index ? (o.geometry = o.geometry.toNonIndexed()) : o.geometry, P = g.attributes.position, uv = new Float32Array(P.count * 2); let ok = true;
    for (let t = 0; t < P.count; t += 3) { a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2); m.copy(a).add(b).add(c).multiplyScalar(1 / 3); const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), h = atlas.on.find(q => q.flat && q.nn.dot(n) > .99 && Math.abs(m.dot(n) - q.d) < .02 && m.dot(q.U) > q.u0 && m.dot(q.U) < q.u0 + q.su && m.dot(q.W) > q.v0 && m.dot(q.W) < q.v0 + q.sv); if (!h) { ok = false; break; } [a, b, c].forEach((p, k) => { const [s, r] = chartUV(h, p); uv[(t + k) * 2] = s / atlas.w; uv[(t + k) * 2 + 1] = r / atlas.h; }); }
    if (ok) { g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); out.add(o); } }); return out;
}

// ------------------------------------------------------------------ what each lamp is like
const lum = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722, norm = (h, sat = 1) => { const c = new THREE.Color(h), a = [c.r, c.g, c.b], l = lum(a); return a.map(v => (l + (v - l) * sat) / l); };
// ================== PALETTE: every colour and level of the picture, one row per map. Hex = lamp colour as the eye sees it, numbers = strength.
export const PALETTES = {
  v1: { sick: '#cfeed0', cold: '#cfe2ea', warm: '#ffdcae', dying: '#efbfe6', emergency: '#ff4a2c', exit: '#a9c4de', vending: '#cfe6ff', sign: '#7dffb0', street: '#ff9c3c', bus: '#e4f4ff', busdoor: '#fff1d8', shelter: '#d8ecff', contrast: 1, tube: 1, ambient: [.62, .95, 1.25], amb: .19, expose: 3.1, haze: 1, shadow: [.90, 1.02, 1.05], warmSat: .92, coolSat: .90, darkSat: .55, torch: [1, .93, .79] },
  sfu: {
    sick: '#ff8a1c', cold: '#ff7d14', warm: '#ff9626',   // the three kinds of working lamp: all high-pressure sodium, about 2000 K, slightly apart
    dying: '#b4d867',                                    // the contrasting sick ones: green-white mercury
    white: '#d3e4ff', night_in: '#7fa6e0',               // lobby, lift cars and dark room: the only cold light indoors. night_in = sky through the study glass
    level: { white: 2.3, dark: 2.1, study: .34, studyOut: 1.5, cab: 3.2, night: .7, street: 1500 }, // how strong each of those is (studyOut = the same lamp seen from the steps)
    alive: 8, stretches: 3, contrast: 2, revive: 0,      // working lamps on the whole level; how many of them are the sick colour; how many more the breakers bring back
    toe: .55,                                            // light below about this much sinks to black: keeps pools small and lets no bounce lift the dark (0 = off)
    emergency: '#ff2412', exit: '#ffb060', vending: '#ffb45c', sign: '#7dffb0', street: '#ffb052', bus: '#d9f2ff', busdoor: '#fff0d2', shelter: '#cfe4ff', // exit = lobby at the top of the ramp
    tube: 1.6, ambient: [.80, .86, 1.0], amb: .026,         // what a dark-adapted eye finds between lamps
    expose: 3.0, haze: .30, shadow: [1.0, .985, .97], warmSat: 1.16, coolSat: .92, darkSat: .72, torch: [1, .985, .955], beam: 950, reach: 21, near: 26, bounce: .85,
    night: { zenith: [.0010, .0027, .0070], horizon: [.0036, .0080, .0155], sodium: [.0120, .0076, .0028], ambient: [.30, .74, 1.25], amb: .055, street: .95, lobby: .5, bus: 1.7 }, // no red in the sky or it goes violet against the lamps
  },
};
export const palette = MAP => PALETTES[MAP.palette || (MAP.stairs ? 'sfu' : 'v1')];
let torchReach = 34, TINT = {}, PAL_AMB = [1, 1, 1], PAL_TUBE = 1; const setTint = C => { for (const k of ['sick', 'cold', 'warm', 'dying', 'emergency', 'exit', 'vending', 'sign', 'street', 'bus', 'busdoor', 'shelter']) TINT[k] = norm(C[k], k === 'emergency' ? .92 : .96).map(v => Math.min(v, 3.2)); TINT.lobby = TINT.exit; TINT.white = norm(C.white || C.cold, .96); TINT.cab = TINT.white; TINT.nightin = norm(C.night_in || C.exit); };
class Tube { // fluorescent on a failing ballast. I = light out, ends = glow at the electrodes, hue = 0 healthy .. 1 starved (pinkish/brown)
  constructor(d, i) { this.d = d; this.i = i; const r = hash(i + 3.3), dying = d.dying; this.tint = d.s === 'emergency' ? TINT.emergency : dying ? TINT.dying : d.white || d.s === 'dark' ? TINT.white : d.s === 'study' ? TINT.warm : r < .5 ? TINT.sick : r < .72 ? TINT.cold : TINT.warm; this.gain = d.s === 'emergency' ? .068 : .85 + hash(i + 9) * .3; this.I = 0; this.ends = 0; this.t = hash(i) * 9; this.mode = 'off'; this.left = 0; this.kill = 0; this.age = 0; this.q = 1; this.v = 1; this.seq = i * 17; this.dead = !!d.gone; if (d.lv) this.gain = d.lv; }
  r() { return hash(this.seq++ * 1.37 + this.i * 7.1); }
  want(pw) { const s = this.d.s; if (s === 'dark') return this.lit ? 1 : 0; return s === 'emergency' ? 1 - pw * .85 : s === 'dead' ? (pw > .3 && !this.dead ? 1 : 0) : 1; }
  update(dt, pw, dread, md, trip) {
    if (this.d.s === 'emergency') { const w = this.want(pw) * (trip > 0 ? .9 : 1); this.I += (w - this.I) * Math.min(1, dt * 5); if (md < 6 && dread > .45 && this.r() < dt * 5) this.I *= .35; this.ends = this.I; return; }
    if (this.d.s === 'study') { this.t += dt; const w = this.cut ? .4 : .97 + .03 * hash(Math.floor(this.t * 14)); this.I += (w - this.I) * Math.min(1, dt * 20); this.v = this.ends = this.I; return; } // the way out stays lit whatever stands in front of it
    const near = (this.d.s === 'dark' ? .3 : 1) * dread * sstep(11, 3, md); // he drinks the light: nearest go first
    if (near > .42 + hash(this.i + 77) * .3) { if (!this.kill) { this.mode = 'die'; this.left = .5 + this.r() * .7; } this.kill = 2.5 + this.r() * 3; } else if (this.kill > 0) this.kill = Math.max(0, this.kill - dt);
    const live = this.want(pw) > .5 && trip <= 0; this.t += dt; this.left -= dt;
    if (!live) { this.mode = 'off'; this.left = .15 + this.r() * 1.6; } else if (this.kill && this.mode !== 'die') this.mode = 'dark';
    switch (this.mode) {
      case 'off': this.I *= Math.exp(-dt * 26); this.ends *= Math.exp(-dt * 5); if (live && this.left <= 0) { this.mode = 'strike'; this.n = 2 + (this.r() * 5 | 0); this.left = .08; } break;
      case 'strike': // preheat glow at the ends, a few failed arcs, then it catches
        this.ends += (.8 - this.ends) * Math.min(1, dt * 9); this.I *= Math.exp(-dt * 30); if (this.left <= 0) { if (this.n-- > 0) { this.I = .25 + this.r() * .8; this.left = .05 + this.r() * this.r() * .7; } else { this.mode = 'run'; this.left = 2 + this.r() * 9; this.age = 0; } } break;
      case 'run': { this.age += dt; const warm = .82 + .18 * Math.min(1, this.age / 25), f = this.d.s === 'flicker'; let t = warm; if (f || near > .15) { if (this.left <= 0) { const z = this.r(); this.mode = z < .45 ? 'stutter' : z < .75 ? 'brown' : 'off'; this.left = this.mode === 'brown' ? .5 + this.r() * 1.8 : this.mode === 'off' ? .2 + this.r() * 2.4 : .25 + this.r() * .8; } } this.v += (t - this.v) * Math.min(1, dt * 14); this.I = this.v * (f ? .93 + .07 * Math.sin(this.t * 61 + this.i) * this.r() : 1); this.ends = this.I; break; }
      case 'stutter': if (this.r() < dt * 24) this.I = this.r() < .45 ? .05 + this.r() * .2 : .6 + this.r() * .55; this.ends = Math.max(this.I, .5); if (this.left <= 0) { this.mode = 'run'; this.left = 1.2 + this.r() * this.r() * 13; } break;
      case 'brown': this.v += (.16 + .1 * Math.sin(this.t * 23) * this.r() - this.v) * Math.min(1, dt * 5); this.I = this.v; this.ends = .6; if (this.left <= 0) { this.mode = this.r() < .5 ? 'stutter' : 'run'; this.left = .3 + this.r(); } break;
      case 'die': if (this.r() < dt * 26) this.I = this.r() < .5 ? .08 : .5 + this.r() * .8; this.ends = .9; if (this.left <= 0) { this.mode = 'dark'; } break;
      case 'dark': this.I *= Math.exp(-dt * 20); this.ends += ((this.kill > 0 ? .07 : .6) - this.ends) * Math.min(1, dt * 3); if (!this.kill) { this.mode = 'strike'; this.n = 3; this.left = .3; } break;
    }
    this.hue = clamp(1 - this.I) * .8;
  }
  color(o) { const k = this.I * this.gain * (this.d.white ? .985 + .03 * hash(Math.floor(this.t * 31)) : 1) * (this.d.s === 'emergency' ? 1 : PAL_TUBE), h = this.d.s === 'emergency' ? 0 : (this.hue || 0); o[0] = this.tint[0] * k * (1 + h * .35); o[1] = this.tint[1] * k * (1 - h * .12); o[2] = this.tint[2] * k * (1 - h * .2); return o; }
}

export const TIERS = [
  { name: 'low phone', msaa: 2, torch: 512, aux: 512, hero: 0, refl: 0, vol: 8, volDiv: 4, ao: 0, bloom: 4, motes: 90, glow: 4, blur: 0, bi: 0, dprMax: 1.25 },
  { name: 'phone', msaa: 2, torch: 1024, aux: 512, hero: 1, refl: .36, vol: 14, volDiv: 3, ao: 6, bloom: 5, motes: 220, glow: 6, blur: 0, bi: 1, dprMax: 1.5 },
  { name: 'desktop', msaa: 4, torch: 2048, aux: 1024, hero: 1, refl: .6, vol: 26, volDiv: 2, ao: 12, bloom: 6, motes: 520, glow: 8, blur: 1, bi: 1, dprMax: 2 },
];
const NCAP = 12;
// ------------------------------------------------------------------ shader pieces injected into every standard material
const GL_PARS = `
varying vec3 vLW;precision highp sampler3D;uniform sampler3D uPT;uniform vec4 uP0,uP1;uniform float uAmb,uProbeK;uniform vec3 uAmbC;uniform vec4 uHero,uHeroC,uHeroAx;uniform vec3 uActor;uniform vec4 uBnc,uDk;uniform vec2 uQ;uniform float uToe,uDkOn,uSil;float inDark(vec3 p){if(uDkOn>.5)return 1.;vec3 a=smoothstep(vec3(-.05,-.05,.0),vec3(.0,.0,.22),vec3(p.x-uDk.x,uDk.y-p.x,p.z-uDk.z));return 1.-a.x*a.y*a.z*step(p.z,uDk.w+.4)*step(p.y,2.6);}bool isBnc(vec3 p){vec3 d=p-(viewMatrix*vec4(uBnc.xyz,1.)).xyz;return dot(d,d)<1e-4;}vec3 toe(vec3 e){float l=dot(e,vec3(.2126,.7152,.0722));float w=smoothstep(.55,.95,e.b/max(l,1e-4))*smoothstep(.04,.22,l);return e*l/(l+uToe*(1.-w)+1e-5);}
uniform vec4 uCL[8];uniform vec3 uCC[8];uniform float uCOn;float inC(vec3 p){return uCOn*max(step(p.x,-68.9)*smoothstep(-13.,-18.,p.z),max(step(p.z,-34.5),step(55.,p.x)));}
void lampsAt(vec3 p,out vec3 F,out vec4 D){F=vec3(0.);vec3 m=vec3(0.);float t=1e-5;for(int i=0;i<8;i++){vec3 d=uCL[i].xyz-p;float r2=dot(d,d);vec3 l=d/sqrt(r2+1e-4);float e=uCL[i].w/(r2+2.5)*(.42+.58*smoothstep(-.05,.5,l.y));F+=uCC[i]*e;m+=l*e;t+=e;}float up=.2+.8*smoothstep(2.6,6.,p.y)*smoothstep(16.,8.,p.y);F+=vec3(1.45,.86,.44)*up;t+=.9*up;float q=length(m);D=vec4(m/max(q,1e-5),clamp(q/t,0.,.86));}
void probe(vec3 p,out vec3 F,out vec4 D){float ck=inC(p);if(ck>.999){lampsAt(p,F,D);return;}vec3 g=(p-uP0.xyz)/uP1.xyz;g.y=clamp(g.y,0.,uP1.w-1.);vec3 uvw=vec3((g.x+.5)/uP0.w,(g.y+.5)/(2.*uP1.w),(g.z+.5)/uHeroAx.w);vec4 a=texture(uPT,uvw),b=texture(uPT,uvw+vec3(0.,.5,0.));F=a.rgb;float l=max(dot(a.rgb,vec3(.2126,.7152,.0722)),1e-5);float m=length(b.xyz);D=m>1e-6?vec4(b.xyz/m,clamp(m/l,0.,.96)):vec4(0.,1.,0.,0.);if(ck>0.){vec3 F2;vec4 D2;lampsAt(p,F2,D2);F=mix(F,F2,ck);D=mix(D,D2,ck);D.xyz=normalize(D.xyz+1e-5);}}
vec3 wdir(vec3 n){return normalize((vec4(n,0.)*viewMatrix).xyz);}
// nothing that is not a number, or too big for a half float, may leave a material: one bad texel would spread through mips and blurs
vec3 okL(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return clamp(vec3(b.x==0x7f800000u?0.:c.x,b.y==0x7f800000u?0.:c.y,b.z==0x7f800000u?0.:c.z),0.,6e4);}
`;
const CUBIC = `uniform vec2 uLS;vec3 lmTex(sampler2D t,vec2 uv){
if(uQ.x<.5)return textureLod(t,uv,0.).rgb;
vec2 p=uv*uLS-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f,w0=f2-.5*(f3+f),w1=1.5*f3-2.5*f2+1.,w3=.5*(f3-f2),w2=1.-w0-w1-w3;w0=(1.-f)*(1.-f)*(1.-f)/6.;w1=(4.-6.*f2+3.*f3)/6.;w3=f3/6.;w2=1.-w0-w1-w3;vec2 s0=w0+w1,s1=w2+w3,a=(p-.5+w1/s0)/uLS,b=(p+1.5+w3/s1)/uLS;
return (textureLod(t,vec2(a.x,a.y),0.).rgb*s0.x+textureLod(t,vec2(b.x,a.y),0.).rgb*s1.x)*s0.y+(textureLod(t,vec2(a.x,b.y),0.).rgb*s0.x+textureLod(t,vec2(b.x,b.y),0.).rgb*s1.x)*s1.y;
}`;
// share of the baked light that comes from the roaming lamp, so an actor's shadow can be cut out of it
const HERO = `float heroCut(vec3 wn,vec3 E){
#if defined(USE_SHADOWMAP)&&NUM_SPOT_LIGHT_SHADOWS>1
 if(uHero.w<=.001)return 1.;vec3 d=uHero.xyz-vLW;float r2=dot(d,d);vec3 l=d/sqrt(max(r2,1e-8));float ax=dot(l,uHeroAx.xyz);float e=uHeroC.a*max(dot(wn,l),0.)*sqrt(max(1.-ax*ax,0.))/max(r2,.3);float fr=clamp(e/max(dot(E,vec3(.2126,.7152,.0722)),1e-4),0.,.93);
 vec4 sc=vSpotLightCoord[1];if(sc.w<=0.)return 1.;vec2 q=abs(sc.xy/sc.w-.5);float edge=smoothstep(.5,.42,max(q.x,q.y));if(edge<=0.)return 1.;
 float sh=getShadow(spotShadowMap[1],spotLightShadows[1].shadowMapSize,1.,spotLightShadows[1].shadowBias,spotLightShadows[1].shadowRadius,sc);return 1.-fr*uHero.w*edge*(1.-sh);
#else
 return 1.;
#endif
}`;
const LM_FRAG = `
{vec3 F;vec4 D;vec3 gn=wdir(nonPerturbedNormal),wn=wdir(normal);probe(vLW+gn*.35,F,D);vec3 E=lmTex(tLM,vLMuv);float amb=(1.-D.w)*.25,dg=D.w*max(dot(gn,D.xyz),0.)+amb,dn=D.w*max(dot(wn,D.xyz),0.)+amb;
E*=heroCut(gn,E);
#ifdef STREETMAP
E=toe(E);
#endif
CAPAO
irradiance+=E*clamp(dn/max(dg,.06),.45,1.7);
#ifndef IS_FLOOR
vec3 sv=reflectedLight.directDiffuse;IncidentLight il;il.direction=normalize((viewMatrix*vec4(D.xyz,0.)).xyz);il.color=E*D.w/max(dg,.12);il.visible=true;RE_Direct(il,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);reflectedLight.directDiffuse=sv;
#endif
}`;
const PROBE_FRAG = `
{vec3 F;vec4 D;vec3 wn=wdir(normal);probe(vLW+wn*.25,F,D);F*=uProbeK;
#ifdef HUNTER
F*=uSil;
#endif
#ifdef DIMGLASS
F*=.10;
#endif

#ifdef STREETMAP
F=toe(F*.5)*2.;
#endif
#if defined(ACTOR)&&defined(STREETMAP)
F/=1.+dot(F,vec3(.2126,.7152,.0722))*.10;
#endif
#ifdef BEAST
F=mix(F,vec3(dot(F,vec3(.2126,.7152,.0722)))*vec3(1.02,.96,1.14),.62);
#endif
IncidentLight il;il.direction=normalize((viewMatrix*vec4(D.xyz,0.)).xyz);il.color=F*D.w;il.visible=true;RE_Direct(il,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
irradiance+=F*(1.-D.w)*.25*(.75-.25*wn.y)+uAmb*ACTK*(.62+.38*wn.y)*uAmbC;
#ifdef NORIM
#elif !defined(ACTOR)
{float fz=1.-saturate(dot(normal,geometryViewDir));fz*=fz*fz;reflectedLight.indirectSpecular+=(F*.05+uAmb*uAmbC*.55)*fz*(.35+.65*max(wn.y,0.));}
#else
{float fz=1.-saturate(dot(normal,geometryViewDir));fz*=fz;vec3 bd=uBnc.xyz-vLW;float b2=dot(bd,bd);vec3 bn=bd/sqrt(max(b2,1e-8));
 // cloth and hair scatter at the edge: lit floor ahead wraps round the shoulders, tubes run along the top
 reflectedLight.indirectSpecular+=(F*(.10+.90*max(dot(wn,D.xyz),0.))*FUZZ+uBnc.w*vec3(1.,.93,.8)*pow(clamp(.62+.38*dot(wn,bn),0.,1.),2.)*RIMK/(b2+.6)+uAmb*.10*(.5+.5*wn.y))*fz*(1.-.85*fz*fz)*(1.-metalnessFactor);}
#endif
#ifdef HAS_ENV
vec3 refK=F*uEnvK;const vec3 LW=vec3(.2126,.7152,.0722);
#ifdef STREETMAP
radiance=vec3(dot(radiance,LW));
#endif
radiance*=refK;irradiance-=envIrr;
#ifdef USE_CLEARCOAT
#ifdef STREETMAP
clearcoatRadiance=vec3(dot(clearcoatRadiance,LW));
#endif
clearcoatRadiance*=refK;
#endif
#endif
}`;
// three's own light loop with two physical corrections: a torch reflector is not a point, so it does not explode at arm's length; the bounce lamp may be scaled per material
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace('texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy )', 'textureLod( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy, 5. * smoothstep( 6., 1.2, distance( spotLight.position, geometryPosition ) ) )').replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight );/*PT*/').replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight );{vec3 sd=spotLight.position-geometryPosition;float s2=dot(sd,sd);directLight.color*=s2/(s2+TNEAR)*smoothstep(.01,1.5,s2);/*SP*/}') + '\n/*IR*/';
const CAPS = `uniform vec4 uCap[${NCAP}];float capAO(vec3 p){float o=1.;for(int i=0;i<${NCAP};i++){vec4 c=uCap[i];if(c.w<=0.)continue;vec3 d=c.xyz-p;float l2=dot(d,d),r2=c.w*c.w;if(l2>r2*36.)continue;float l=sqrt(l2);o*=1.-clamp(max(d.y/l,.12)*r2/max(l2,r2),0.,1.)*.95*smoothstep(6.,3.,l/c.w);}return o;}`;
// standing water that follows the slab: level set against several octaves of the scanned floor, so the shore is ragged; a meniscus bends the light at the lip
const WATER = `float fbW=texture2D(tDm,vWP.xz*.061+.13).g*.62+texture2D(tDm,vWP.zx*.19+.4).g*.36+tA.g*.30+dl*.42;
 float wl=mk.g*1.35-fbW*1.05-.02;gWl=wl;gWet=smoothstep(-.004,.018,wl);float damp=smoothstep(-.30,.0,wl)*step(.004,mk.g);`;
const REFL_PARS = `uniform sampler2D tRf;uniform mat4 uRM;uniform float uRfK,uTime;uniform vec4 uDrip[6];float gWl;vec2 gRip;
vec2 rain(vec2 p,float t){vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.1:3.3)+float(k)*7.7,c=floor(q);float r=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5),a=fract(t*.9+r);r=fract(sin(dot(c+floor(t*.9+r)*3.1,vec2(269.5,183.3)))*43758.5);vec2 v=q-c-.5-(vec2(r,fract(r*17.))-.5)*.4;float l=length(v),w=l-a*.42;g+=v/max(l,.02)*cos(w*62.)*exp(-w*w*700.)*(1.-a)*.16*step(r,.5);}return g;}
vec2 ripple(vec2 p,float t){vec2 g=vec2(0.);for(int i=0;i<6;i++){vec4 d=uDrip[i];if(d.w<=0.)continue;vec2 v=p-d.xy;float r=length(v),a=t-d.z;if(a<0.||a>2.6||r>1.7)continue;float w=r-a*.55;float e=exp(-w*w*60.)*exp(-a*1.5)*d.w;g+=v/max(r,.02)*cos(w*46.)*e;}
 g+=.0045*vec2(sin(p.x*9.+t*1.1+sin(p.y*7.-t*.7)),cos(p.y*8.-t*.9+sin(p.x*6.+t*.5)));return g;}`;
const REFL_FRAG = `
#ifdef USE_REFL
if(uQ.y>.5){vec3 wv=normalize(cameraPosition-vLW);float cr=roughnessFactor;vec3 wn=wdir(normal);float nv=clamp(wv.y,.03,1.);
 vec2 off=gWet>.5?gRip*.35:(wn.xz)*.10;vec4 rc=uRM*vec4(vLW.x,max(vLW.y,0.),vLW.z,1.);vec2 ruv=rc.xy/rc.w+off*vec2(1.,.8);
 float lod=clamp(cr*7.5,0.,5.5),st=cr*cr*.32;vec3 r=vec3(0.);float ws=0.;for(int i=0;i<5;i++){float k=(float(i)-1.6);float w=exp(-k*k*.32);r+=min(textureLod(tRf,ruv+vec2(0.,k*st*.35),lod).rgb,vec3(24.))*w;ws+=w;}r/=ws;
 float f0=mix(.04,.021,gWet),f=f0+(max(1.-cr,f0)-f0)*pow(1.-nv,5.);f*=mix(1.-cr*.55,1.,gWet);
 reflectedLight.indirectSpecular+=r*f*uRfK;reflectedLight.indirectDiffuse*=1.-gWet*f;}
#endif`;

export function makeLighting({ renderer, scene, camera, MAP, level, actors, quality = 2 }) {
  const PAL = palette(MAP); setTint(PAL); torchReach = PAL.reach || 34; PAL_AMB = PAL.ambient.slice(); PAL_TUBE = PAL.tube;
  const lamps = lampDefs(MAP, level); if (MAP.study) hangLamps(level, MAP, lamps, PAL); else openDoorway(level, MAP);
  let q = quality, T = TIERS[q]; const P = probeGrid(MAP), nl = lamps.length, np = P.nx * P.ny * P.nz;
  { // most of the lamps are long dead: keep a few, far apart, one of them over the start
    const n = palette(MAP).alive, live = lamps.filter(l => l.kind === 'tube' && (l.s === 'on' || l.s === 'flicker')); if (n && live.length > n) { const D = (a, x, z) => Math.hypot(a.p[0] - x, a.p[2] - z), S = MAP.lift || MAP.spots.start, keep = [live.reduce((a, b) => D(b, S.x, S.z) < D(a, S.x, S.z) ? b : a)], all = lamps.filter(l => l.kind === 'tube' && l.s !== 'emergency' && l.i < MAP.lights.length), hole = []; let pool = live;
      for (let h = palette(MAP).stretches || 0; h--;) { const c = all.map(l => [Math.min(D(l, S.x, S.z) - 6, ...hole.map(q => D(l, q.p[0], q.p[2]))), l]).filter(q => pool.filter(l => D(l, q[1].p[0], q[1].p[2]) > 15).length >= n - 1).sort((a, b) => b[0] - a[0])[0]; if (c) { hole.push(c[1]); pool = pool.filter(l => l === keep[0] || D(l, c[1].p[0], c[1].p[2]) > 15); } }
      while (keep.length < Math.min(n, pool.length)) keep.push(pool.filter(l => !keep.includes(l)).map(l => [Math.min(...keep.map(k => D(l, k.p[0], k.p[2]))) + (l.s === 'flicker' ? 3 : 0), l]).sort((a, b) => b[0] - a[0])[0][1]); live.forEach(l => { if (!keep.includes(l)) { l.s = 'dead'; level.fixtures[l.i].state = 'dead'; } }); } }
  { const fl = lamps.filter(l => l.s === 'flicker'), nd = Math.min(palette(MAP).contrast, fl.length); for (let i = 0; i < nd; i++) fl[Math.floor((i + (nd > 1 ? .5 : hash(fl.length + 2))) * fl.length / nd)].dying = 1; lamps.filter(l => l.s === 'dead').forEach((l, i, a) => { l.gone = palette(MAP).revive === 0 ? true : palette(MAP).revive === undefined ? i % 5 === 3 : i % Math.max(1, Math.floor(a.length / palette(MAP).revive)) !== 1; }); }
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = true; scene.background = new THREE.Color(0x000000); scene.fog = null;
  // the scans are darker than real concrete once graded by mats.js; bring the slab back to an honest albedo (.2-.3) so bounce light exists
  for (const [n, k] of Object.entries(MAP.slabs ? { floor: 2.5, ceiling: 2.6, wall: 1, column: 1, rampm: 3 } : { floor: 2.5, ceiling: 2.3, wall: 3.6, column: 2.1, rampm: 3 })) if (MATS[n] && !MATS[n].userData.lifted) { MATS[n].color.multiplyScalar(k); MATS[n].userData.lifted = 1; }
  if (MAP.stairs) for (const [n, k] of Object.entries({ st_conc: 2.2, st_step: 2.2, st_walkm: .9, st_roadm: .5, st_soil: .7 })) if (MATS[n]) MATS[n].color.multiplyScalar(k);
  const atlas = buildAtlas(level, MAP), decals = adoptDecals(level.root, atlas);
  // ---- baked data, or an analytic stand-in when this map has not been baked yet
  let meta = null, F; if (has('lm/meta.txt')) { meta = JSON.parse(new TextDecoder().decode(buf('lm/meta.txt'))); if (meta.sig !== mapSig(MAP) || meta.w !== atlas.w || meta.h !== atlas.h || meta.n !== nl) { console.warn('lightmaps are for another map: run python3 tools/bake.py'); meta = null; } else if (meta.soft !== mapSig(MAP, 1)) console.warn('cars or props moved since the bake: python3 tools/bake.py refreshes their shadows'); }
  F = meta ? (meta.k ? decodeSparse(buf('lm/probes.bin'), meta, nl) : pack(decodeProbes(new Uint8Array(buf('lm/probes.bin')), meta, nl, np))) : pack(roughProbes(lamps, P, level.solids));
  const pm = new Float32Array(np * 6), half = new Uint16Array(np * 2 * 4), ptex = new THREE.Data3DTexture(half, P.nx, P.ny * 2, P.nz); Object.assign(ptex, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });
  // ---- uniforms shared by reference with every patched material
  const U = { uPT: { value: ptex }, uP0: { value: new THREE.Vector4(P.x0, P.y0, P.z0, P.nx) }, uP1: { value: new THREE.Vector4(P.dx, P.dy, P.dz, P.ny) }, uAmb: { value: .02 }, uAmbC: { value: new V3(...PAL.ambient) }, uProbeK: { value: 1 }, uHero: { value: new THREE.Vector4 }, uHeroC: { value: new THREE.Vector4 }, uHeroAx: { value: new THREE.Vector4(1, 0, 0, P.nz) }, uActor: { value: new V3 }, uToe: { value: PAL.toe || 0 }, uDk: { value: MAP.dark ? new THREE.Vector4(MAP.dark.x0, MAP.dark.x1, MAP.dark.z0, MAP.dark.z1) : new THREE.Vector4 }, uDkOn: { value: MAP.dark ? 0 : 1 }, uCL: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -90, 0, 0)) }, uCC: { value: Array.from({ length: 8 }, () => new V3) }, uCOn: { value: 0 }, uWx: { value: new THREE.Vector4(.5, .4, 0, 0) }, uWo: { value: new THREE.Vector4 }, uSil: { value: 1 }, uQ: { value: new THREE.Vector2 }, uBnc: { value: new THREE.Vector4 }, uCap: { value: Array.from({ length: NCAP }, () => new THREE.Vector4) }, uLS: { value: new THREE.Vector2(atlas.w, atlas.h) }, tLM: { value: null }, uEnvK: { value: 1 }, tRf: { value: null }, uRM: { value: new THREE.Matrix4 }, uRfK: { value: 1 }, uTime: { value: 0 }, uDrip: { value: Array.from({ length: 6 }, () => new THREE.Vector4) } };
  // ---- live lightmap mixer: 8-bit per-lamp layers -> one HDR map, only when a lamp changed
  const mixer = meta ? (meta.k ? makeMixer2 : makeMixer)(renderer, meta, atlas, U) : null;
  // ---- real lights: torch, the roaming shadow lamp, torch bounce, one effect lamp. Never added or removed, so shaders compile once.
  const torch = new THREE.SpotLight('#fff1da', 0, torchReach, .56, .25, 2), aux = new THREE.SpotLight('#ffffff', 0, 30, .6, .5, 2), bounce = new THREE.PointLight('#fff', 0, 9, 2), fxp = new THREE.PointLight('#ff9a30', 0, 13, 2);
  torch.map = cookie(renderer); torch.castShadow = true; torch.shadow.camera.near = .07; torch.shadow.bias = -.0006; torch.shadow.normalBias = .012; torch.shadow.radius = 1.6; aux.shadow.bias = -.0012; aux.shadow.normalBias = .02; aux.shadow.radius = 3.5; torch.name = 'torch'; aux.name = 'aux';
  scene.add(torch, torch.target, aux, aux.target, bounce, fxp);
  // what is behind the shutter: nothing but lit fog above a ramp
  const E = MAP.exit, NIGHT = MAP.stairs ? PAL.night : null, EX = exitX(MAP), es = exitS(MAP), sky = NIGHT ? makeNight(scene, MAP, PAL, U) : null, dawn = new THREE.Mesh(new THREE.BoxGeometry(E.ramp + 1, MAP.h + 5, E.w + 5), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float k,uTime;void main(){float h=smoothstep(-1.,4.,p.y),d=smoothstep(-${(E.ramp / 2).toFixed(1)},${(E.ramp / 2).toFixed(1)},p.x*${es}.);gl_FragColor=vec4(mix(vec3(.62,.80,1.),vec3(.36,.50,.70),h)*k*(.15+.95*d)*(.96+.04*sin(p.z*1.3+uTime*.2)),1.);}` }));
  dawn.position.set(EX + es * (.32 + (E.ramp + 1) / 2), (MAP.h + 5) / 2 - .3, E.z); dawn.name = 'dawn'; dawn.visible = false; scene.add(dawn);
  const fx = makeFx({ scene, MAP, level, U, tier: () => T, torch }), post = makePost({ renderer, scene, camera, MAP, U, P, torch, aux, tier: () => T });
  const sky2 = NIGHT ? makeWeather({ scene, MAP, U, tier: () => T, torch, actors, lamps: level.campus?.lamps, noise: post.med.tN3.value }) : null, glass = level.stairs?.door?.glass ? makeGlass({ scene, MAP, level }) : null;
  // animals: two pinpoint embers that follow the nearest pairs of eyes, and one hanging lamp over the pen
  const embers = GAME_MODE === 'animals' || MAP.stairs ? [0, 1].map(() => { const l = new THREE.PointLight('#ff2a08', 0, .75, 2); scene.add(l); return l; }) : [], eyeFx = GAME_MODE === 'animals' || MAP.stairs ? makeEyes(scene) : null, pen = MAP.kennel ? makePenLamp(scene, MAP, PAL) : null;
  const cabs = level.lifts && MAP.study ? makeCabs(scene, MAP, level, PAL) : null; fxp.name = 'fxp';
  // first person: her head is hidden from her own eyes, never from the puddles
  if (actors?.mother?.setFirstPerson) { const m = actors.mother, o = m.setFirstPerson; let fp = false; m.setFirstPerson = b => { fp = !!b; o(b); }; post.S.mirror = on => { if (fp) o(!on); }; }
  // ---- materials
  const seen = new WeakSet, tubes = lamps.map((d, i) => d.kind === 'tube' ? new Tube(d, i) : null), tubeMats = tubes.map((t, i) => t ? tubeMaterial() : null);
  const lens = MAP.stairs ? new THREE.BoxGeometry(1.88, .05, .22) : null; level.fixtures.forEach((f, i) => { f.tubes.forEach(t => { t.material = tubeMats[i]; t.castShadow = false; }); if (lens) { const q = new THREE.Mesh(lens, lensMaterial(tubeMats[i])); q.position.y = -.036; q.castShadow = false; f.tubes.forEach(t => t.visible = false); f.group.add(q); } f.lamp = tubes[i]; f.housing.traverse(o => { if (o.isMesh) o.userData.minor = 1; }); });
  // a black stand-in of the same shape, so every shader is built once, with reflections in it
  let env = null, shot = false; { const rt = new THREE.WebGLCubeRenderTarget(96, { type: THREE.HalfFloatType }), pm = new THREE.PMREMGenerator(renderer); for (let i = 0; i < 6; i++) { renderer.setRenderTarget(rt, i); renderer.clear(); } renderer.setRenderTarget(null); env = pm.fromCubemap(rt.texture).texture; rt.dispose(); } const lmSet = new Set([...LMN.filter(n => !MAP.slabs || n !== 'stops'), ...Object.keys(level.meshes).filter(n => LMX.test(n))].map(n => level.meshes[n]).filter(Boolean)); decals.forEach(d => lmSet.add(d));

  function patch(o) {
    if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (let m of ms) {
      if (!m || !m.isMeshStandardMaterial) continue; const lm = lmSet.has(o) && !!meta, floor = o === level.meshes.floor, street = /^st_(road|walk)$/.test(o.name); if (seen.has(m)) { if (m.userData.lmMode !== lm) { m = o.material = cloneFor(m); } else continue; }
      seen.add(m); m.userData.lmMode = lm; const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), sign = /exitsign/.test(m.name), vend = /vending/.test(m.name);
      if (!lm && !floor) { m.envMapIntensity = 1; if (env) m.envMap = env; }
      const beast = /beasthide/.test(key), who = actorOf(o) || (beast ? 1 : 0); m.onBeforeCompile = (s, r) => {
        prev.call(m, s, r); Object.assign(s.uniforms, U); if (street) s.uniforms.uShore = { value: /road/.test(o.name) ? .4 : .3 }; const e = !!m.envMap; let v = s.vertexShader, f = s.fragmentShader; s.defines = s.defines || {};
        v = v.replace('#include <common>', `#include <common>\nvarying vec3 vLW;${lm ? 'attribute vec2 uv1;varying vec2 vLMuv;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n\n#ifdef USE_INSTANCING\nvLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvLW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\n${lm ? 'vLMuv=uv1;' : ''}`);
        f = f.replace('#include <common>', `#include <common>\n${e ? '#define HAS_ENV\nuniform float uEnvK;' : ''}\n${floor || street ? '#define IS_FLOOR\n#define USE_REFL\n' + (street ? 'uniform float uShore;float gWet;' : '') + REFL_PARS : ''}` + GL_PARS + (lm ? CUBIC + 'uniform sampler2D tLM;varying vec2 vLMuv;' : '') + (lm || floor ? CAPS : ''));
        f = f.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + HERO);
        f = `#define TNEAR ${(PAL.near || 1.1).toFixed(1)}\n${who === 2 || beast ? '#define HUNTER\n' : ''}${m.name === 'st_windows' ? '#define DIMGLASS\n' : ''}${m.userData.norim ? '#define NORIM\n' : ''}${MAP.stairs ? '#define STREETMAP\n' : ''}#define FUZZ ${MAP.stairs ? '.045' : '.13'}\n${beast ? '#define BEAST\n' : ''}#define ACTK ${who ? (who === 2 ? '1.1' : '1.7') : '1.'}\n#define RIMK ${who === 2 ? '.05' : '.30'}\n${who ? '#define ACTOR\n' : ''}` + f;
        f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 nx=dFdx(normal),ny=dFdy(normal);roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(.45,.6*(dot(nx,nx)+dot(ny,ny)))));}');
        f = f.replace('#include <lights_fragment_begin>', LFB.replace('/*PT*/', who === 2 ? 'if(isBnc(pointLight.position))directLight.color*=.28*smoothstep(.7,1.9,vLW.y);' : floor || street ? 'if(isBnc(pointLight.position))directLight.color*=0.;' : '').replace('/*SP*/', who === 2 ? 'directLight.color*=.42*mix(.16,1.,smoothstep(.75,1.75,vLW.y));' : ''));
        if (who) f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=mix(.18,1.,metalnessFactor);');
        const cap = `float capa=${floor || lm ? 'capAO(vLW)' : '1.'};${lm ? 'E*=mix(1.,capa,.9);' : ''}`;
        let body = lm ? LM_FRAG.replace('CAPAO', cap) : PROBE_FRAG; if (floor && !lm) body = `\n{vec3 F;vec4 D;vec3 wn=vec3(0.,1.,0.);probe(vLW+wn*.2,F,D);irradiance+=(F*(D.w*max(D.y,0.)+(1.-D.w)*.25)+uAmb)*capAO(vLW);}`;
        if (e) f = f.replace('/*IR*/', 'vec3 irr0=irradiance;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nvec3 envIrr=irradiance-irr0;\n' + body); else f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>' + body);
        if (floor) { if (f.includes('gWet=smoothstep(')) f = f.replace(/gWet=smoothstep\([^;]*;float damp=[^;]*;/, WATER).replace('max(damp*.75,gWet)', 'max(damp*.8,gWet)'); f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + REFL_FRAG)
          .replace('normal=normalize(mix(normal,nonPerturbedNormal,gWet*.96));', `gRip=ripple(vWP.xz,uTime);{vec2 sl=vec2(dFdx(gWl),dFdy(gWl));vec3 wx=dFdx(vLW),wz=dFdy(vLW);vec2 gr=vec2(dot(sl,vec2(wx.x,wz.x)),dot(sl,vec2(wx.z,wz.z)))/max(dot(wx.xz,wx.xz)+dot(wz.xz,wz.xz),1e-7);float lip=smoothstep(.0,.012,gWl)*smoothstep(.05,.016,gWl);vec2 q=-normalize(gr+1e-6)*lip*.22-gRip;vec3 wn=normalize(vec3(q.x,1.,q.y));normal=normalize(mix(normal,normalize((viewMatrix*vec4(wn,0.)).xyz),gWet*.97));}`); }
        if (street) f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{float a=texture2D(map,vWP.xz*.043+.2).g,b=texture2D(map,vWP.zx*.17+.6).g,c=tA.g;float lv=a*1.5+b*.7+c*.35;gWl=uShore*2.2*.30-lv*.42;gWet=smoothstep(-.01,.02,gWl);diffuseColor.rgb*=mix(.62,.35,gWet);roughnessFactor=mix(clamp(roughnessFactor*.55,.22,.5),.03,gWet);}`)
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\ngRip=rain(vWP.xz,uTime);normal=normalize(mix(normal,normalize((viewMatrix*vec4(-gRip.x,1.,-gRip.y,0.)).xyz),mix(.35,.97,gWet)));').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + REFL_FRAG);
        f = f.replace('#include <opaque_fragment>', (MAP.dark ? 'outgoingLight*=inDark(vLW);\n' : '') + 'outgoingLight=okL(outgoingLight);\n#include <opaque_fragment>');
        if (sign) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float g=max(vColor.g-vColor.r*.6,0.)+step(.6,min(vColor.r,min(vColor.g,vColor.b)));totalEmissiveRadiance+=vec3(.10,.95,.42)*g*1.5*step(.4,vON.z);}');
        s.vertexShader = v; s.fragmentShader = f; m.userData.shader = s; if (beast) m.userData.beast = 1;
      };
      m.customProgramCacheKey = () => key + '|L' + (lm ? 1 : 0) + (floor ? 1 : street ? 'street' : 0) + (m.envMap ? 1 : 0) + who + (beast ? 'b' : '') + (m.userData.norim ? 'n' : '') + (m.name === 'st_windows' ? 'w' : ''); m.needsUpdate = true;
    }
  }
  function cloneFor(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; }
  scene.traverse(o => { if (/^st_(pines|ivy)$/.test(o.name) && !o.material.userData.dim) { o.material.userData.dim = 1; o.material.color.multiplyScalar(/pines/.test(o.name) ? .30 : .55); o.material.roughness = Math.max(o.material.roughness, .7); o.material.userData.norim = 1; } });
  for (const q of level.sensor || []) { q.dot.position.set(MAP.dark.door, 2.06, q.z + (q.n === 'in' ? -.035 : .035)); q.dot.scale.setScalar(1.3); q.dot.material.emissiveIntensity = 14; q.dot.castShadow = false; } // it was buried in the lintel
  if (level.stairs) { // outdoors: what glows, what must not show upside down in the mirror
    for (const n of ['road', 'walk', 'far', 'lines', 'joints', 'curb', 'nosing', 'bank']) if (level.meshes['st_' + n]) level.meshes['st_' + n].userData.noRefl = 1; scene.traverse(o => { if (/^st_ivy$/.test(o.name)) o.userData.noRefl = 1; if (/glass/i.test(o.name) || o.material?.name === 'st_glass') o.castShadow = false; });
    level.stairs.bus?.root.traverse(o => { if (o.isMesh && o.material.name === 'st_busglass') { o.material = o.material.clone(); o.material.emissive.set(PAL.bus); o.material.emissiveIntensity = 1.3; o.material.opacity = .62; } });
  }
  scene.traverse(o => { if (/^st_glass/.test(o.material?.name || '')) { o.material.color.set('#0a1012'); o.material.opacity = .22; } });
  if (level.meshes.st_lit) { const m = level.meshes.st_lit.material, o = m.onBeforeCompile; m.emissiveIntensity = 1.1; m.emissive.set('#ffc27a'); m.roughness = .12; m.onBeforeCompile = (s, r) => { o.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float y=vLW.y*3.1,b=.62+.38*smoothstep(.25,.6,abs(fract(vLW.y*17.)-.5)*2.),w=floor(vLW.z/2.1);float h=fract(sin(w*91.7)*4375.5);totalEmissiveRadiance*=step(.62,h)*b*(.25+.9*smoothstep(-.6,1.,sin(vLW.z*2.9+h*6.)))*(.45+.55*h);}'); }; m.customProgramCacheKey = () => 'stlit'; }
  // two objects may share one scan material but need different light paths: split before patching
  { const by = new Map; scene.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial) { const k = lmSet.has(o) && !!meta, m = o.material; if (!by.has(m)) by.set(m, { [k]: m }); const e = by.get(m); if (!e[k]) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; const kk = m.customProgramCacheKey(); c.customProgramCacheKey = () => kk; e[k] = c; } o.material = e[k]; } }); }
  function actorOf(o) { for (let p = o; p; p = p.parent) { if (actors?.monster && p === actors.monster.root) return 2; if (actors && (p === actors.mother?.root || p === actors.stroller?.root)) return 1; } return 0; }
  let kids = 0; const actorObjs = actors ? [actors.mother, actors.stroller, actors.monster].filter(Boolean) : [], contacts = [];
  const own = new Map; function fpOwn(o) { if (!MAP.stairs || !o || !actors?.stroller) return false; if (!own.has(o)) { let r = false; for (let p = o; p; p = p.parent) if (p === actors.stroller.root) r = true; own.set(o, r); } return own.get(o); }
  function adopt() { kids = scene.children.length; scene.traverse(patch); scene.traverse(o => { if (!o.isMesh) return; if (/beasthide/.test(o.material?.customProgramCacheKey?.() || '')) o.layers.enable(2); if (actorOf(o) !== 1) o.layers.enable(3); }); } // layer 3: what the pram's own torch may cast, so her hoods do not cut a wedge out of the beam
  for (const a of actorObjs) { a.root.traverse(o => { if (o.isMesh) { o.layers.enable(2); if (/torchbody/i.test(o.name)) o.castShadow = false; o.frustumCulled = o.isSkinnedMesh ? false : o.frustumCulled; } if (/^(?!.*(ik|pole|target)).*(foot|wheel|caster|tyre)/i.test(o.name) && !/end|toe/i.test(o.name) && !contacts.some(c => c.o.parent === o || o.parent === c.o)) contacts.push({ o, r: /wheel|tyre|caster/i.test(o.name) ? .1 : .13, a }); }); }
  function setTier(n) { q = n; T = TIERS[q]; torch.shadow.mapSize.set(T.torch, T.torch); torch.shadow.map?.dispose(); torch.shadow.map = null; aux.castShadow = !!T.aux; if (T.aux) { aux.shadow.mapSize.set(T.aux, T.aux); aux.shadow.map?.dispose(); aux.shadow.map = null; } U.uQ.value.set(T.bi, T.refl ? 1 : 0); post.setTier(); fx.setTier(); if (W) post.resize(W, Ht, dpr); }

  // ---- state
  const AUTO = !/[?&]shot\b/.test(location.search), CAP = [.25e6, .5e6, 1e6, 1.8e6, 3.2e6, 1e9]; let lite = 0, capI = AUTO ? 2 : 5, capTop = 5, paceT = 0, paceN = 0, paceS = 0, paceBig = false, wantD = 1, W = 0, Ht = 0, dpr = 1, time = 0, tripT = 0, surge = 0, sparkT = 0, stut = 1, stT = 0, dread = 0, power = 0, first = true, frame = 0, heroI = -1, heroK = 0, expo = 1, torchK = 0, monOn = false, exitK = 0, darkLit = true, halves = null, ambSent = 0, sparkP = new V3; const cur = lamps.map(() => [0, 0, 0]), sent = lamps.map(() => [-1, 0, 0]), tp = new V3, td = new V3, tq = new THREE.Quaternion, v = new V3, w = new V3, ray = new THREE.Raycaster;
  const inBox = lamps.map(l => !!MAP.dark && l.kind === 'sign' && l.p[0] > MAP.dark.x0 && l.p[0] < MAP.dark.x1 && l.p[2] > MAP.dark.z0 - .1 && l.p[2] < MAP.dark.z1), nightLamp = NIGHT ? lamps.filter(l => l.kind === 'street').sort((a, b) => Math.abs(a.p[2] - E.z) - Math.abs(b.p[2] - E.z))[0] : null, pl = new V3, mp = new V3(0, -50, 0), exitSun = lamps.find(l => l.kind === 'exit');
  const CP = level.campus, campusF = (p, chan) => { let s = 0; for (let i = 0; i < 8; i++) { const l = U.uCL.value[i], dx = l.x - p.x, dy = l.y - p.y, dz = l.z - p.z, r2 = dx * dx + dy * dy + dz * dz; s += l.w / (r2 + 2.5) * U.uCC.value[i].getComponent(chan % 3) * (.42 + .58 * sstep(-.05, .5, dy / Math.sqrt(r2 + 1e-4))); } return s + [.2, .118, .06][chan % 3]; };
  const sampleF = (p, chan) => { if (CP && U.uCOn.value > .5 && chan < 3 && inCampus(p.x, p.z)) return campusF(p, chan); const g = (a, n) => clamp(a, 0, n - 1.001), x = g((p.x - P.x0) / P.dx, P.nx), y = g((p.y - P.y0) / P.dy, P.ny), z = g((p.z - P.z0) / P.dz, P.nz), i = x | 0, j = y | 0, k = z | 0, a = x - i, b = y - j, c = z - k; let s = 0; for (let n = 0; n < 8; n++) { const I = i + (n & 1), J = j + (n >> 1 & 1), K = k + (n >> 2), wt = (n & 1 ? a : 1 - a) * (n & 2 ? b : 1 - b) * (n & 4 ? c : 1 - c); s += wt * pm[(I + P.nx * (J + P.ny * K)) * 6 + chan]; } return s; };
  const L = {
    tubes, lamps, U, torch, aux, atlas, post, fx, meta, weather: sky2, onFlicker: null,
    /** 0..1: probe light plus the torch if the point stands in its beam */
    lightAt(p) { const y = p.y < .5 ? 1 : p.y; v.set(p.x, y, p.z); const f = sampleF(v, 0) * .2126 + sampleF(v, 1) * .7152 + sampleF(v, 2) * .0722; const tl = PAL.toe ? f * f / (f + PAL.toe * 2) : f; let r = 1 - Math.exp(-tl * .55); if (torchK > .1) { w.copy(v).sub(tp); const d = w.length(), c = w.dot(td) / Math.max(d, .01); if (d < 16) r = Math.max(r, sstep(.86, .96, c) * clamp(1.2 - d / 14)); } return clamp(r); },
    event(n, p) { if (n === 'glass') { glass?.burst(p); surge = .25; } if (n === 'kennel') pen?.fail(); if (n === 'kennelend') pen?.die(); if (n === 'reset') { pen?.reset(); glass?.crack(0); } if (n === 'surge') surge = 1; if (n === 'trip') tripT = 1.1; if (n === 'spark') { sparkT = .55; if (p) sparkP.copy(p); fx.spark(sparkP); } },
    warm(f) { return post.warm(f); },
    setQuality(n) { if (n !== q) setTier(n); }, resize(a, b, d) { W = a; Ht = b; wantD = d; dpr = Math.min(d, T.dprMax, Math.sqrt(CAP[capI] / (a * b))); renderer.setPixelRatio(dpr); renderer.setSize(a, b, false); post.resize(a, b, dpr); },
    update(dt, s) {
      dt = Math.min(dt, .1); time = s.t ?? time + dt; dread += ((s.dread || 0) - dread) * Math.min(1, first ? 1 : dt * 3); { const pw = s.power || 0; power = MAP.dark ? 0 : pw; if (MAP.dark) { const lit = pw > .3; darkLit = lit; U.uDkOn.value = lit ? 1 : 0; for (const t of tubes) if (t?.d.s === 'dark') { t.lit = lit; const f = level.fixtures[t.d.i]; f.state = lit ? 'on' : 'dead'; f.group.visible = lit; } } } tripT = Math.max(0, tripT - dt); surge = Math.max(0, surge - dt * 1.4); if (s.playerPos) pl.copy(s.playerPos); else pl.copy(camera.position); monOn = !!s.monsterPos; if (monOn) mp.copy(s.monsterPos);
      if (scene.children.length !== kids || frame < 3) adopt(); U.uTime.value = time;
      // tubes. The first call runs the ballasts for a few seconds so nobody sees the whole garage strike at once
      const camp = CP && s.stage ? 1 : 0, far = camp && inCampus(camera.position.x, camera.position.z) && (camera.position.x > -60 || camera.position.z < -15); L.campus = far; if (CP) { U.uCOn.value = camp; CP.root.visible = !!camp && s.stage !== 'door' || far; if (CP.root.visible) { v.set(0, 0, -1).applyQuaternion(camera.quaternion); const cx = camera.position.x + v.x * 9, cz = camera.position.z + v.z * 9; near8 = CP.lamps.map(l => [Math.hypot(l.p.x - cx, l.p.z - cz) - l.i * .1, l]).sort((a, b) => a[0] - b[0]); const n9 = near8[8]?.[0] ?? 1e9, nk = near8.slice(0, 8).map(e => clamp((n9 - e[0]) / 5)); near8 = near8.slice(0, 8).map(e => e[1]); near8.forEach((l, i) => { const f = hash(l.p.x * .37) < .16 ? (hash(Math.floor(time * 11) + l.p.x) < .2 ? .35 : 1) : 1; U.uCL.value[i].set(l.p.x, l.p.y, l.p.z, l.i * f * CK * nk[i]); U.uCC.value[i].set(...l.c); }); for (const n in CP.zones) CP.zones[n].visible = true; } level.stairs.bus.root.visible = !!camp || camera.position.x < -46; }
      if (halves && far) { halves[0].visible = false; halves[1].visible = camera.position.x < -44; } else if (halves) { const out = camera.position.y > MAP.exit.rise + .05 || es * (camera.position.x - EX) > .8; halves[0].visible = !out; halves[1].visible = out; }
      const uCam = far ? 40 : es * (camera.position.x - EX), outside = NIGHT ? sstep(MAP.stairs.door - .6, MAP.stairs.door + 1.4, uCam) : 0; if (MAP.study) for (const t of tubes) if (t?.d.s === 'study') { t.gain = lerp(PAL.level.study, PAL.level.studyOut, outside); t.cut = s.glass > 0 && s.glass < 1 && hash(Math.floor(time * 17)) < s.glass * .5; }
      for (let n = first ? 90 : 1; n--;) for (let i = 0; i < nl; i++) { const t = tubes[i]; if (!t) continue; let md = monOn ? Math.hypot(lamps[i].p[0] - mp.x, lamps[i].p[2] - mp.z) : 99; if (s.threats) for (const h of s.threats) md = Math.min(md, Math.hypot(lamps[i].p[0] - h.x, lamps[i].p[2] - h.z)); const was = t.I; t.update(first ? .05 : dt, power, dread, md, tripT); if (L.onFlicker && !first && Math.abs(t.I - was) > .35) L.onFlicker(i, t.I, lamps[i].p); }
      exitK = MAP.study ? 0 : sstep(0, 1, s.exitOpen || 0); if (cabs) cabs.update(dt, time, s, pl);
      for (let i = 0; i < nl; i++) { const d = lamps[i], c = cur[i]; if (tubes[i]) { tubes[i].color(c); if (surge) for (let k = 0; k < 3; k++) c[k] *= 1 + surge * 1.5; } else { const g = d.kind === 'exit' ? (NIGHT ? .008 : .012) + exitK : d.kind === 'cab' ? PAL.level.cab * cabs.I[d.car] * (d.open ? level.lifts[d.car].k || 0 : 1) : d.kind === 'nightin' ? PAL.level.night : d.kind === 'lobby' ? 1 - (s.glass > 0 && s.glass < 1 && hash(Math.floor(time * 17)) < s.glass * .5 ? .45 : 0) : d.kind === 'street' ? (hash(i + 5) < .2 && hash(Math.floor(time * 9) + i) < .12 ? .5 : 1) * (NIGHT?.street || 1) : /bus/.test(d.kind) ? (NIGHT?.bus || 1) * clamp(1 - (s.busT || 0) * .5) : d.kind === 'shelter' ? .7 : d.kind === 'vending' ? (.8 + .05 * hash(Math.floor(time * 11))) * (tripT > 0 ? 0 : 1) : inBox[i] && !darkLit ? 0 : .55, t = TINT[d.kind]; c[0] = t[0] * g; c[1] = t[1] * g; c[2] = t[2] * g; } const m = tubeMats[i]; if (m) { const t = tubes[i]; m.uniforms.uC.value.setRGB(...c).multiplyScalar(d.s === 'emergency' ? 26 : 9.5); m.uniforms.uE.value.set(t.ends, t.I, time, i); } }
      { const n = NIGHT ? sstep(MAP.stairs.door - 1, MAP.stairs.door + 3, uCam) : 0; for (let k = 0; k < 3; k++) PAL_AMB[k] = NIGHT ? lerp(PAL.ambient[k], PAL.night.ambient[k], n) : PAL.ambient[k]; U.uAmbC.value.set(...PAL_AMB); U.uAmb.value = (NIGHT ? lerp(PAL.amb, PAL.night.amb, n) : PAL.amb) * (1 - dread * .35) * (NIGHT ? 1 + 2.2 * (1 - torchK) * (1 - n) : 1); } const amb = U.uAmb.value * (1 + power * .6); { let mx = Math.abs(amb - ambSent) / .15 + (first ? 1 : 0); for (let i = 0; i < nl; i++) for (let k = 0; k < 3; k++) mx = Math.max(mx, Math.abs(cur[i][k] - sent[i][k]) / (.02 + sent[i][k])); if (mx > (q ? .02 : .05) && (q > 1 || frame % 2 === 0 || mx > .5) || mixer?.fresh()) { mixProbes(); ambSent = amb; mixer?.(cur, amb); for (let i = 0; i < nl; i++) sent[i] = cur[i].slice(); } }
      // torch
      stT -= dt; if (dread > .35 && hash(frame * .71) < dt * (dread - .3) * 5) stT = .06 + hash(frame) * .3 * dread; const goal = s.torchOn ? (stT > 0 ? (hash(Math.floor(time * 28)) < .5 ? .12 : .55) : 1 - dread * .18) : 0; stut = goal > stut ? Math.min(goal, stut + dt * 14) : Math.max(goal, stut - dt * 22); if (first) stut = goal; torchK = stut;
      if (s.torchFrom) { s.torchFrom.updateWorldMatrix(true, false); tp.setFromMatrixPosition(s.torchFrom.matrixWorld); tq.setFromRotationMatrix(s.torchFrom.matrixWorld); td.set(0, 0, -1).applyQuaternion(tq); }
      torch.shadow.camera.layers.mask = fpOwn(s.torchFrom) ? 8 : 1; torch.position.copy(tp); torch.target.position.copy(tp).add(td); torch.intensity = (PAL.beam || 680) * torchK; torch.color.setRGB(PAL.torch[0], lerp(PAL.torch[1], .8, dread * .5 + (1 - torchK) * .4), lerp(PAL.torch[2], .5, dread * .5 + (1 - torchK) * .5));
      { // where the beam lands: a soft lamp there stands in for the first bounce
        const h = torchK > .02 ? hitWorld(tp, td) : 9; L.hit = h; const e = torch.intensity / Math.max(h * h, .5); const hd = Math.hypot(td.x, td.z) || 1, r = Math.min(h * .8, 2.7); bounce.position.set(tp.x + td.x / hd * r, floorAt(tp) * (MAP.study ? 1 : 0) + clamp((lerp(tp.y, tp.y + td.y * h, .75) - floorAt(tp) * (MAP.study ? 1 : 0)) * .6, .35, 1.5), tp.z + td.z / hd * r); bounce.intensity = Math.min(1.3 + e * .10, 5) * torchK * (PAL.bounce || 1); if (bounce.intensity <= 0) bounce.position.y = -40; U.uBnc.value.set(bounce.position.x, bounce.position.y, bounce.position.z, bounce.intensity); bounce.color.setRGB(1, .9, .74); bounce.distance = 5 + h; }
      { const u = es * (mp.x - EX); U.uSil.value = MAP.study && monOn && u > MAP.study.u0 && u < MAP.stairs.door + .3 ? lerp(1, .12, outside) : 1; } // seen from the steps he is only a shape in the lit door
      // roaming lamp: way out > alarm > actor shadow under the strongest tube
      const alarm = s.alarmCar ? level.cars.find(c => c.id === s.alarmCar) : null; level.cars.forEach(c => { if (c.alarmed && c !== alarm) { setLamps(c, 0, 0); c.alarmed = 0; } }); fxp.intensity = 0; fxp.distance = 13; let role = 'hero';
      if (alarm) { role = 'alarm'; const ph = time * 1.45 % 1, a = ph < .5 ? sstep(0, .06, ph) : 1 - sstep(.5, .72, ph), hd = (time * 2.9 % 1) < .5 ? 1 : .08; alarm.alarmed = 1; setLamps(alarm, a, hd); const f = v.set(-Math.sin(alarm.yaw), 0, -Math.cos(alarm.yaw)), hl = alarm.size.z > alarm.size.x ? alarm.size.z / 2 : alarm.size.x / 2; aux.position.copy(alarm.pos).addScaledVector(f, hl + .06); aux.position.y = .72; aux.target.position.copy(aux.position).addScaledVector(f, 4); aux.target.position.y = .62; aux.angle = 1.05; aux.penumbra = .7; aux.color.setRGB(1, lerp(.86, .42, a * (1 - hd)), lerp(.66, .06, a * (1 - hd))); aux.intensity = 26 * a + 95 * hd; fxp.position.copy(alarm.pos).addScaledVector(f, -hl - .3); fxp.position.y = .85; fxp.color.setRGB(1, .4, .05); fxp.intensity = 15 * a; }
      else if (far && near8.length) { role = 'campus'; const l = near8.filter(l => l.p.y > 3).map(l => [Math.hypot(l.p.x - pl.x, l.p.z - pl.z), l]).sort((a, b) => a[0] - b[0])[0]; if (l) { aux.position.copy(l[1].p); aux.position.y -= .15; aux.target.position.set(lerp(l[1].p.x, pl.x, .8), .2, lerp(l[1].p.z, pl.z, .8)); aux.angle = .82; aux.penumbra = .7; aux.color.setRGB(...l[1].c); aux.intensity = l[1].i * 2.2 * sstep(16, 7, l[0]); } }
      else if (cabs?.on) { role = 'cab'; cabs.aim(aux, fxp); }
      else if (MAP.study && pl.y > 1 && es * (pl.x - EX) < MAP.stairs.door + .5 && uCam < MAP.stairs.door - .05) { role = 'night'; const l = nightLamp; aux.position.set(l.p[0], l.p[1] - .1, l.p[2]); aux.target.position.set(EX + es * (MAP.study.u0 + 4.5), E.rise + .4, E.z - (l.p[2] - E.z) * .35); aux.angle = .3; aux.penumbra = .4; aux.color.setRGB(...TINT.street).multiplyScalar(.5); aux.intensity = PAL.level.street * (1 - sstep(MAP.stairs.door - .9, MAP.stairs.door - .1, uCam)); }
      else if (NIGHT && es * (pl.x - EX) > MAP.stairs.door - 3.5 && pl.y > -1 && (!MAP.study || uCam > MAP.stairs.door - .05)) { role = 'lobby'; const y = E.rise; if (MAP.study) { const q = lamps.find(l => l.s === 'study').p; aux.position.set(q[0], y + 1.72, lerp(E.z, q[2], .45)); } else aux.position.set(EX + es * 13.2, y + 1.7, E.z + .45); aux.target.position.set(EX + es * (MAP.stairs.foot - 1), .3, E.z - .2); }
      else if (exitK > .02 && Math.hypot(pl.x - EX, pl.z - E.z) < 26) { role = 'exit'; if (NIGHT) { aux.position.set(EX + es * 15.6, E.rise + 2.1, E.z + .4); aux.target.position.set(EX - es * 5, -.4, E.z - .3); } else { aux.position.set(EX + es * E.ramp * .62, MAP.h + 1.15, E.z + .5); aux.target.position.set(EX - es * 5, 0, E.z - .3); } }
      else if (pen && pen.near(pl) && pen.k > .001) { role = 'kennel'; pen.aim(aux); fxp.position.copy(pen.pos); fxp.color.copy(aux.color); fxp.intensity = 1.1 * pen.k; }
      else heroLamp(dt);
      if (role === 'lobby' || role === 'exit') { aux.angle = .42; aux.penumbra = .6; if (role === 'lobby') { aux.angle = .72; aux.penumbra = .5; } if (NIGHT) aux.color.setRGB(...TINT.exit).multiplyScalar(.5); else aux.color.setRGB(.62, .8, 1); aux.intensity = (NIGHT ? 300 : 900) * (role === 'lobby' ? lerp(.07, NIGHT.lobby, sstep(MAP.stairs.door - .3, MAP.stairs.door + 1.6, es * (camera.position.x - EX))) : exitK); }
      if (role !== 'hero') { U.uHero.value.w = 0; heroI = -1; heroK = 0; } aux.shadow.camera.layers.mask = role === 'hero' ? 4 : 1; aux.shadow.autoUpdate = role !== 'hero' || (T.hero && heroI >= 0); L.role = role; aux.shadow.normalBias = role === 'hero' ? .02 : .055; aux.shadow.bias = role === 'hero' ? -.0012 : role === 'kennel' ? -.004 : -.0025; if (role === 'kennel') aux.shadow.normalBias = .06; aux.shadow.radius = role === 'kennel' ? 1 : 3.5;
      if (sparkT > 0) { sparkT -= dt; fxp.position.copy(sparkP); fxp.color.setRGB(.75, .88, 1); fxp.intensity = hash(frame * 3.1) < .55 ? 45 * sparkT : 4; }
      if (s.flash) { fxp.position.copy(pl).setY(1.8); fxp.intensity = Math.max(fxp.intensity, s.flash * 60); fxp.color.setRGB(.8, .9, 1); }
      pen?.update(dt, time); sky2?.update(dt, time, { cam: camera, pl, mp: monOn ? mp : null, out: outside, far, px: Ht * dpr, pw: W * dpr, vol: L.simple ? null : post.R.v?.texture }); if (glass) { glass.crack(Math.min(1, s.glass || 0)); glass.update(dt); }
      { const e = (s.eyes || []).filter(q => q.k > .02).sort((a, b) => a.p.distanceToSquared(camera.position) - b.p.distanceToSquared(camera.position)); eyeFx?.set(s.eyes || [], camera, Ht * dpr); embers.forEach((l, i) => { const q = e[i]; l.intensity = q ? q.k * .12 : 0; if (q) l.position.copy(q.p); }); }
      // contact occluders
      let n = 0; const C = U.uCap.value; for (const c of contacts) if (n < NCAP - 3) { c.o.getWorldPosition(v); { const fy = floorAt(v); C[n++].set(v.x, fy + Math.max((v.y - fy) * .6, c.r * .55), v.z, c.r); } } for (const a of actorObjs) if (n < NCAP) { a.root.getWorldPosition(v); C[n++].set(v.x, v.y + .62, v.z, .34); } while (n < NCAP) C[n++].w = 0;
      U.uActor.value.copy(pl); const here = Math.min(MAP.stairs ? 6 : 3.5, sampleF(v.copy(camera.position), 1)); const ex = PAL.expose / (1 + here * .5 + torchK * (.08 + 1.5 * sstep(4.5, .8, L.hit || 9))); expo += (ex - expo) * (first ? 1 : Math.min(1, dt * (ex > expo ? 1.3 : 2.5))); dawn.material.uniforms.k.value = exitK; dawn.visible = !NIGHT && exitK > .001; sky?.update(camera);
      fx.update(dt, time, { torchK, tp, td, dread, cam: camera, mp: monOn ? mp : null, sampleF }); post.update(dt, { time, dread, torchK, expo, exitK, fp: s.fp, outside, pl, mp: monOn ? mp : null, role, auxOn: role !== 'hero', lamps, cur, power, moving: [pl, mp], extra: far ? near8 : null }); first = false; frame++;
    },
    // 0 full picture, 1 no effects but the same programs, 2 straight to the screen. Setting it true again goes one step simpler
    get simple() { return lite > 0; }, set simple(v) { lite = v ? Math.min(2, lite + 1) : 0; },
    render(dt) { pace(); if (!shot) { shot = true; captureEnv(); } if (lite || post.broken) post.plain(lite > 1); else post.render(dt); },
  };
  let near8 = []; const CK = 1.15;
  // start small, so no weak card gets a frame it cannot finish in time, then grow within a second or two while frames stay quick
  function pace() {
    const now = performance.now(), d = now - paceT; paceT = now; if (!AUTO || !W || d < 3) return;
    if (d <= 1500) paceBig = false; else if (!paceBig) { paceBig = true; paceN = paceS = 0; return; } // one long gap is a hidden tab, two running are a slow card
    paceS += d; if (++paceN < (d > 250 ? 4 : 30)) return; const a = paceS / paceN; paceN = paceS = 0; let n = capI;
    if (a > 140) n = Math.max(0, capI - 1); else if (a > 31) n = Math.max(Math.min(2, capI), capI - 1); else if (a < 21 && capI < capTop && Math.sqrt(CAP[capI] / (W * Ht)) < Math.min(wantD, T.dprMax)) n = capI + 1;
    if (n === capI) return; if (n < capI) capTop = Math.max(2, n); capI = n; L.resize(W, Ht, wantD);
  }
  function setLamps(c, a, hd) { c.lamps.signal.forEach(m => m.material.emissiveIntensity = a * 9); c.lamps.tail.forEach(m => m.material.emissiveIntensity = a * 2.5); c.lamps.head.forEach(m => m.material.emissiveIntensity = hd * 14); }
  function heroLamp(dt) {
    const tgt = monOn && dread > .3 && mp.distanceTo(pl) < 16 ? mp : pl; let bi = -1, bs = .02; if (T.hero) for (let i = 0; i < nl; i++) { const d = lamps[i]; if (d.kind !== 'tube' && d.kind !== 'vending') continue; const r2 = (d.p[0] - tgt.x) ** 2 + (d.p[2] - tgt.z) ** 2 + 2, sc = lum(cur[i]) / r2 * (i === heroI ? 1.35 : 1); if (r2 < 150 && sc > bs) { bs = sc; bi = i; } }
    if (bi !== heroI) { heroK -= dt * 5; if (heroK <= 0 || heroI < 0) { heroI = bi; heroK = 0; } } else heroK = Math.min(1, heroK + dt * 4); if (first) { heroI = bi; heroK = 1; } if (heroI < 0) { U.uHero.value.w = 0; aux.intensity = 0; return; }
    const d = lamps[heroI]; aux.position.set(...d.p); aux.target.position.set(tgt.x, tgt.y + .8, tgt.z); const r = aux.position.distanceTo(aux.target.position); aux.angle = clamp(Math.atan(2.4 / r), .2, 1.05); aux.intensity = 0; U.uHero.value.set(...d.p, heroK); U.uHeroC.value.w = lum(cur[heroI]) * (d.kind === 'tube' ? 1.86 * TUBE_I : .9); U.uHeroAx.value.x = d.ax[0]; U.uHeroAx.value.y = d.ax[1]; U.uHeroAx.value.z = d.ax[2];
  }
  function mixProbes() {
    pm.fill(0); for (let l = 0; l < nl; l++) { const c = cur[l], r = c[0], g = c[1], b = c[2], m = r * .2126 + g * .7152 + b * .0722; if (m < .002) continue; const { id, v: f } = F[l]; for (let n = 0; n < id.length; n++) { const j = n * 4, e = f[j], o = id[n] * 6, k = e * m; pm[o] += e * r; pm[o + 1] += e * g; pm[o + 2] += e * b; pm[o + 3] += k * f[j + 1]; pm[o + 4] += k * f[j + 2]; pm[o + 5] += k * f[j + 3]; } }
    const hf = THREE.DataUtils.toHalfFloat, { nx, ny, nz } = P; let i = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let x = 0; x < nx; x++, i++) { const a = (x + nx * (j + 2 * ny * k)) * 4, b = a + nx * ny * 4, o = i * 6; half[a] = hf(pm[o]); half[a + 1] = hf(pm[o + 1]); half[a + 2] = hf(pm[o + 2]); half[b] = hf(pm[o + 3]); half[b + 1] = hf(pm[o + 4]); half[b + 2] = hf(pm[o + 5]); } ptex.needsUpdate = true;
  }
  // coarse 2D march against the level's solids, enough to place a bounce lamp
  const floorAt = v => v.y > MAP.exit.rise - .35 && MAP.stairs && exitS(MAP) * (v.x - exitX(MAP)) < MAP.stairs.land ? MAP.exit.rise : 0; // the storey a point belongs to
  function hitWorld(o, d) { const fy = MAP.study ? floorAt(o) : 0; let best = 14; if (d.y < -.01) best = Math.min(best, (o.y - fy) / -d.y); if (d.y > .01) best = Math.min(best, ((fy ? fy + MAP.study.h : MAP.h) - o.y) / d.y); for (const s of level.solids) { if (s.off || s.see) continue; let t0 = .05, t1 = best; for (const [a, b, c0, c1] of [[o.x, d.x, s.x0, s.x1], [o.z, d.z, s.z0, s.z1]]) { if (Math.abs(b) < 1e-5) { if (a < c0 || a > c1) t1 = -1; continue; } let p = (c0 - a) / b, r = (c1 - a) / b; if (p > r) [p, r] = [r, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, r); } if (t0 < t1 && o.y + d.y * t0 < s.h && t0 < best) best = t0; } return best; }
  L.hitWorld = hitWorld;
  function captureEnv() { // one look round from the middle of the garage, used as shape for reflections on paint, chrome and wet cloth; its strength follows the local probes
    const rt = new THREE.WebGLCubeRenderTarget(96, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(.3, 60, rt), pm2 = new THREE.PMREMGenerator(renderer); const best = lamps.map((d, i) => [lum(cur[i]), d]).filter(e => e[1].kind === 'tube').sort((a, b) => b[0] - a[0]).slice(0, 4).sort((a, b) => Math.hypot(a[1].p[0], a[1].p[2]) - Math.hypot(b[1].p[0], b[1].p[2]))[0];
    const p = best ? best[1].p : [0, 0, 0]; cc.position.set(p[0] + 1.7, 1.15, p[2] + 1.3); scene.add(cc); const hid = [torch, bounce].map(l => [l, l.intensity]); hid.forEach(h => h[0].intensity = 0); fx.show(false); const hv = halves?.map(h => h.visible); halves?.forEach(h => h.visible = true); actorObjs.forEach(a => a.root.visible = false); const rk = U.uRfK.value; U.uRfK.value = 0; cc.update(renderer, scene); U.uRfK.value = rk; halves?.forEach((h, i) => h.visible = hv[i]); actorObjs.forEach(a => a.root.visible = true); fx.show(true); hid.forEach(h => h[0].intensity = h[1]); scene.remove(cc);
    const old = env; env = pm2.fromCubemap(rt.texture).texture; old?.dispose(); const f = sampleF(cc.position, 1); U.uEnvK.value = 1 / Math.max(f, .15); rt.dispose(); pm2.dispose(); scene.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial && !lmSet.has(o) && o !== level.meshes.floor) { o.material.envMap = env; } }); kids = scene.children.length;
  }
  if (MAP.study) { // the garage and everything west of it never share a view: draw only the half she is in
    const gi = new THREE.Group, go = new THREE.Group, bx = new THREE.Box3; level.root.updateMatrixWorld(true); for (const o of level.root.children.slice()) { bx.setFromObject(o); if (bx.isEmpty()) continue; const a = es * (bx.min.x - EX), b = es * (bx.max.x - EX), lo = Math.min(a, b), hi = Math.max(a, b); if (o === level.stairs?.bus?.root) continue; if (lo > .4) go.add(o); else if (hi < .7) gi.add(o); } gi.name = 'half_in'; go.name = 'half_out'; level.root.add(gi, go); halves = [gi, go];
  }
  setTier(q); L.setTier = setTier; return L;
}
export const TUBE_I = 9; // luminous strength per metre of healthy tube; the baker reads this from the dump

// ------------------------------------------------------------------ outdoors: low wet cloud carrying the town's sodium glow, conifers against it. No stars, no black dome.
function makeNight(scene, MAP, PAL, U) {
  const n = PAL.night, es = exitS(MAP), v = a => 'vec3(' + a.map(x => x.toFixed(4)).join(',') + ')';
  const m = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float uTime;
  float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*8.7)*.08;}
  float tree(float a,float n,float lo,float hi,float el,float sd){float t=0.;for(int k=-1;k<=1;k++){float c=floor(a*n)+float(k),x=(a*n-c-.5-(h1(c+sd)-.5)*.7),h=mix(lo,hi,h1(c*1.7+sd)),y=el/h;float w=(1.-y)*(.42+.2*h1(c+sd+4.))*(.78+.22*abs(fract(y*(7.+5.*h1(c)))-.5)*2.);t=max(t,smoothstep(.03,-.03,abs(x)-w)*step(y,1.));}return max(t,step(el,lo*.55));}
  void main(){vec3 r=normalize(d);float el=r.y,a=atan(r.z,r.x*${es}.)/6.2831853+.5;vec2 q=r.xz/(max(el,0.)+.16);float c=fb(q*1.1+uTime*.006),c2=fb(q*2.7-uTime*.004);float hz=exp(-max(el,0.)*4.2);
  vec3 s=mix(${v(n.zenith)},${v(n.horizon)},hz);s+=${v(n.sodium)}*exp(-max(el,0.)*9.)*smoothstep(.32,.8,c*.7+c2*.4);s*=.75+.5*c;
  float f=tree(a,46.,.10,.21,el,3.);s=mix(s,${v(n.horizon)}*.34+${v(n.sodium)}*.05,f);f=tree(a,25.,.13,.30,el,11.);s=mix(s,${v(n.horizon)}*.09,f);gl_FragColor=vec4(s,1.);}` }));
  m.renderOrder = -10; m.name = 'night'; m.frustumCulled = false; scene.add(m); const X = exitX(MAP) + es * (MAP.stairs.door + 6);
  return { mesh: m, update(cam) { m.position.set(cam.position.x, -.4, cam.position.z); m.visible = Math.abs(cam.position.x - X) < 45; } };
}

function makePenLamp(scene, MAP, PAL) { // one hard lamp hung over the pen. When it fails the cord slips and it swings low, so whatever moves inside is thrown across floor, walls and slab
  const K = MAP.kennel, z = (K.z0 + K.z1) / 2, cx = (K.x0 + K.x1) / 2, A = new V3(cx + .25, MAP.h - .02, z - .15), pos = new V3, axis = new V3, c = new THREE.Color().setRGB(...norm(PAL.warm, .86)), blk = new THREE.MeshStandardMaterial({ color: '#0c0b0a', roughness: .7, name: 'cord' }), bulb = new THREE.Mesh(new THREE.SphereGeometry(.042, 14, 12), new THREE.MeshBasicMaterial({ color: '#000' })), cord = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 5).translate(0, -.5, 0), blk), cap = new THREE.Mesh(new THREE.CylinderGeometry(.024, .034, .08, 12), blk), G = new THREE.Group(); for (const o of [bulb, cord, cap]) { o.castShadow = false; G.add(o); } G.position.copy(A); G.name = 'penlamp'; scene.add(G); let mode = 0, t0 = 0, len = .42, vl = 0;
  return { pos, k: 1, fail() { mode = 1; t0 = 0; }, die() { mode = 2; t0 = 0; }, reset() { mode = 0; t0 = 0; len = .42; vl = 0; }, near: p => Math.hypot(p.x - cx, p.z - z) < 20,
    aim(a) { a.position.copy(pos); a.target.position.copy(pos).addScaledVector(axis, 2); a.angle = 1.22; a.penumbra = .25; a.color.copy(c); a.intensity = 150 * this.k; },
    update(dt, t) { t0 += dt; const goal = mode ? 1.12 : .42; if (len < goal || vl) { vl += (len < goal ? 9.8 : -60) * dt; len += vl * dt; if (len > goal) { len = goal; vl = vl > .6 ? -vl * .25 : 0; } if (!mode) { len = goal; vl = 0; } } const amp = mode === 0 ? .03 : mode === 1 ? Math.min(.62, .16 + t0 * .16) : .6 * Math.exp(-t0 * .2), w = Math.sqrt(9.81 / len); G.rotation.set(Math.sin(t * w) * amp * .6, 0, Math.cos(t * w * .93 + .6) * amp); cord.scale.y = len; cap.position.y = -len; bulb.position.y = -len - .06; pos.set(0, -len - .06, 0).applyEuler(G.rotation).add(A); axis.copy(pos).sub(A).normalize(); axis.x *= 1.9; axis.z *= 1.9; axis.normalize(); const k = mode === 0 ? .94 + .06 * hash(Math.floor(t * 13)) : mode === 1 ? (hash(Math.floor(t * 9)) < .10 + Math.min(.22, t0 * .02) ? .10 : .65 + .45 * hash(Math.floor(t * 17) + 3)) : (t0 < 1.6 ? (hash(Math.floor(t * 21)) < .5 ? .02 : .55) : .035); this.k += (k - this.k) * Math.min(1, dt * 24); bulb.material.color.copy(c).multiplyScalar(this.k * 15 + .02); } };
}
function makeCabs(scene, MAP, level, PAL) { // the car: a white panel overhead that is never quite steady, and while it moves the light of each floor slides through the crack of the doors
  const F = MAP.lift, bar = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color().setRGB(...TINT.white) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform float t;uniform vec3 c;void main(){float w=fract(p.y*.36+t),b=smoothstep(.0,.05,w)*smoothstep(.30,.20,w),x=abs(p.z);float k=smoothstep(.013,.006,x)*7.+exp(-x*x*900.)*.35;gl_FragColor=vec4(c*k*b*smoothstep(0.,.06,p.y)*smoothstep(2.1,2.0,p.y),1.);}', side: THREE.DoubleSide }), cars = {}, I = { down: 1, up: 1 }; let ph = 0, was = -1, move = 0;
  for (const n of ['down', 'up']) { const l = level.lifts[n], d = Math.sign(l.glow.position.x - l.pos.x) || 1, m = new THREE.Mesh(new THREE.PlaneGeometry(.24, 2.1).rotateY(Math.PI / 2).translate(0, 1.05, 0), bar); m.position.set(l.pos.x + d * .10, l.pos.y, l.pos.z); m.visible = false; m.frustumCulled = false; m.name = 'liftbar'; scene.add(m); l.root.traverse(o => { if (o.isMesh) o.userData.minor = 0; }); l.glow.castShadow = false; l.glow.material = l.glow.material.clone(); cars[n] = { l, d, m }; }
  const inside = (c, p) => { const u = c.d * (p.x - c.l.pos.x); return u > -.15 && u < F.depth + .1 && Math.abs(p.z - c.l.pos.z) < F.hw + .15 && Math.abs(p.y - c.l.pos.y) < 1.9; };
  return { I, on: null, update(dt, t, s, pl) { const L = s.lift, ride = L?.st === 'ride' || (s.intro != null && s.intro < .8 && (level.lifts.down.k || 0) < .03), at = L?.at || 'down', up = ride && s.intro == null && at === 'down'; move += ((ride ? 1 : 0) - move) * Math.min(1, dt * 2.5); ph += dt * move * .62 * (up ? 1 : -1); bar.uniforms.t.value = ph; this.on = null; this.pulse = 0;
      for (const n in cars) { const c = cars[n], k = c.l.k || 0; if (inside(c, pl) || k > .03 && Math.hypot(pl.x - c.l.pos.x, pl.z - c.l.pos.z) < 5 && Math.abs(pl.y - c.l.pos.y) < 1.2 && (!this.on || n === at)) this.on = c;
        const h = hash(Math.floor(t * 23) + (n === 'up' ? 50 : 0)), j = ride ? (h < .10 * move ? .12 : h < .24 ? .55 : .85 + h * .15) : (h < .012 ? .6 : .97 + .03 * h); I[n] += (j - I[n]) * Math.min(1, dt * 30); c.m.visible = move > .05 && inside(c, pl) && k < .05; c.l.glow.material.emissive.setRGB(...TINT.white); c.l.glow.material.emissiveIntensity = 5.5 * I[n]; }
      const w = ((ph + .5) % 1 + 1) % 1; this.pulse = move * Math.max(0, 1 - Math.abs(w - .5) * 5); },
    aim(a, f) { const c = this.on, n = c === cars.up ? 'up' : 'down', p = c.l.pos, x = p.x + c.d * F.depth * .5; a.position.set(x, p.y + 2.03, p.z); a.target.position.set(x - c.d * .12, p.y, p.z); a.angle = 1.28; a.penumbra = .5; a.color.setRGB(...TINT.white).multiplyScalar(.6); a.intensity = 15 * PAL.level.cab * I[n]; f.position.set(x - c.d * .1, p.y + 1.25, p.z); f.color.copy(a.color); f.distance = 2.6; f.intensity = 2.2 * I[n] + this.pulse * .5; } };
}
function lensMaterial(m) { // ribbed wraparound diffuser: two hot lines of lamp behind yellowed plastic, visible from far down the hall and in the wet floor
  return new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: 'varying vec3 p,n,v;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: `uniform vec3 uC;uniform vec4 uE;varying vec3 p,n,v;void main(){float a=abs(p.x)/.94,z=abs(abs(p.z)-.055),l=exp(-z*z*900.)*.85+.15;float side=step(.105,abs(p.z));l=mix(l,.30+.25*smoothstep(-.025,.025,p.y),side);l*=(.86+.14*sin(p.x*420.))*mix(1.,.30,smoothstep(.82,1.,a));float sw=1.+.22*sin(p.x*17.+uE.z*31.)*clamp(1.-uE.y*1.25,0.,1.)*step(.03,uE.y);vec3 c=uC*sw*l*.62;c+=vec3(1.,.42,.16)*uE.x*(1.-min(uE.y,1.))*smoothstep(.7,.97,a)*1.1;c+=vec3(.05,.042,.03)*.25;gl_FragColor=vec4(c,1.);}` });
}
function tubeMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color }, uE: { value: new THREE.Vector4 } }, vertexShader: 'varying float x;varying vec3 n,v;void main(){x=position.x/.93;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform vec3 uC;uniform vec4 uE;varying float x;varying vec3 n,v;void main(){float a=abs(x),end=smoothstep(.80,.97,a),black=smoothstep(.90,1.,a);float sw=1.+.22*sin(x*17.+uE.z*31.)*clamp(1.-uE.y*1.25,0.,1.)*step(.03,uE.y);vec3 c=uC*sw*mix(1.,.35,black);
    c+=vec3(1.,.42,.16)*uE.x*(1.-min(uE.y,1.))*end*2.2;c+=vec3(.012,.013,.012);c*=.55+.45*max(dot(n,v),0.);gl_FragColor=vec4(c,1.);}` });
}
function cookie(renderer) { // what a cheap torch really throws: off-centre filament spot, dark ring, bright rim, reflector scallops, dust and a thumb smear on the lens
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), D = im.data, sm = (a, b, v) => sstep(a, b, v); let sd = 3; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, dots = Array.from({ length: 46 }, () => [r() * 2 - 1, r() * 2 - 1, .008 + r() * r() * .05, .05 + r() * .22]);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = (i + .5) / S * 2 - 1, w = (j + .5) / S * 2 - 1, R = Math.hypot(u, w), A = Math.atan2(w, u), hx = u - .035, hy = (w + .03) * 1.12, h = Math.hypot(hx, hy);
    let e = .95 * Math.exp(-h * h / .028) + .34 * (1 - sm(.27, .37, R + .012 * Math.sin(A * 9 + 1))) + .13 * Math.exp(-(((R - .365 - .008 * Math.sin(A * 5)) / .022) ** 2)) * (.7 + .3 * Math.sin(A * 3 + 2)) + (torchReach < 30 ? .19 : .115) * (1 - sm(.45, .93, R)) * (1 + (torchReach < 30 ? .08 : .22) * Math.sin(A * 13 + Math.sin(A * 4) * 2)); e *= 1 - .30 * Math.exp(-(((u * .8 + w * .6 - .12) / .07) ** 2)) * sm(.5, .1, Math.abs(u * .6 - w * .8));
    for (const [a, b, q, k] of dots) { const d = Math.hypot(u - a * .7, w - b * .7); if (d < q * 2) e *= 1 - k * (1 - sm(q * .4, q * 1.8, d)); } e *= 1 - sm(.88, .985, R); const g = Math.pow(clamp(e), 1 / 2.2), o = (j * S + i) * 4, wr = sm(.3, .9, R); D[o] = 255 * g; D[o + 1] = 255 * g * (1 - wr * .05); D[o + 2] = 255 * g * (1 - wr * .16); D[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const pack = A => A.map(f => { const id = []; for (let i = 0; i < f.length / 4; i++) if (f[i * 4] > 1e-3) id.push(i); const v = new Float32Array(id.length * 4); id.forEach((i, n) => v.set(f.subarray(i * 4, i * 4 + 4), n * 4)); return { id: Uint16Array.from(id), v }; });
function decodeSparse(ab, meta, nl) { let o = 0; const b = new Uint8Array(ab); return Array.from({ length: nl }, (_, l) => { const n = meta.pcount[l], id = new Uint16Array(ab.slice(o, o + n * 2)), v = new Float32Array(n * 4), r = meta.prange[l]; o += n * 2; for (let i = 0; i < n; i++, o += 4) { const e = b[o] / 255; v[i * 4] = e * e * e * r; for (let c = 1; c < 4; c++) v[i * 4 + c] = b[o + c] / 127.5 - 1; } return { id, v }; }); }
function decodeProbes(b, meta, nl, np) { return Array.from({ length: nl }, (_, l) => { const o = new Float32Array(np * 4), r = meta.prange[l]; for (let i = 0; i < np; i++) { const k = (l * np + i) * 4, e = b[k] / 255; o[i * 4] = e * e * e * r; for (let c = 1; c < 4; c++) o[i * 4 + c] = b[k + c] / 127.5 - 1; } return o; }); }
function roughProbes(lamps, P, solids) { // no bake: unshadowed-by-props line lamps, blocked by walls and posts, plus a guess at bounce
  const S = solids.filter(s => s.h > 2 && !s.see && !s.gate), block = (ax, az, bx, bz) => { for (const s of S) { let t0 = 0, t1 = 1; for (const [a, d, c0, c1] of [[ax, bx - ax, s.x0, s.x1], [az, bz - az, s.z0, s.z1]]) { if (Math.abs(d) < 1e-6) { if (a < c0 || a > c1) t1 = -1; continue; } let p = (c0 - a) / d, r = (c1 - a) / d; if (p > r) [p, r] = [r, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, r); } if (t0 < t1) return true; } return false; };
  return lamps.map(l => { const o = new Float32Array(P.nx * P.ny * P.nz * 4), I = l.kind === 'tube' ? TUBE_I * l.len : l.kind === 'exit' ? 20 : l.I; let i = 0; for (let k = 0; k < P.nz; k++) for (let j = 0; j < P.ny; j++) for (let n = 0; n < P.nx; n++, i++) { const x = P.x0 + n * P.dx, y = P.y0 + j * P.dy, z = P.z0 + k * P.dz; let e = 0, vx = 0, vy = 0, vz = 0; for (const s of [-.4, 0, .4]) { const dx = l.p[0] + l.ax[0] * l.len * s - x, dy = l.p[1] - y, dz = l.p[2] + l.ax[2] * l.len * s - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 400 || block(x, z, x + dx, z + dz)) continue; const q = I / 3 / Math.max(d2, .4), d = Math.sqrt(d2); e += q; vx += q * dx / d; vy += q * dy / d; vz += q * dz / d; } const dd = (l.p[0] - x) ** 2 + (l.p[2] - z) ** 2, b = I * .035 / (3 + dd * .16) * (dd < 500 ? 1 : 0), t = e + b; o[i * 4] = t; o[i * 4 + 1] = vx / t; o[i * 4 + 2] = vy / t; o[i * 4 + 3] = vz / t; } return o; });
}
function makeMixer(renderer, meta, atlas, U) {
  const { w, h, layers } = meta, data = new Uint8Array(w * h * 4 * layers), arr = new THREE.DataArrayTexture(data, w, h, layers); arr.minFilter = arr.magFilter = THREE.NearestFilter; arr.unpackAlignment = 1; let ready = 0; const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }); U.tLM.value = rt.texture;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  for (let l = 0; l < layers; l++) { const im = new Image(); pending.push(new Promise((r, j) => { im.onload = () => { for (let k = 0; k < 3; k++) { x.drawImage(im, 0, -k * h); const s = x.getImageData(0, 0, w, h).data; for (let i = 0, o = l * w * h * 4 + k, n = w * h * 4; i < n; i += 4) data[o + i] = s[i]; } if (++ready === layers) arr.needsUpdate = true; r(); }; im.onerror = () => j(new Error('bad lightmap ' + l)); })); im.src = URL.createObjectURL(new Blob([buf(`lm/l${l}.jpg`)], { type: 'image/jpeg' })); }
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, defines: { N: layers }, uniforms: { t: { value: arr }, M: { value: Array.from({ length: layers }, () => new THREE.Matrix3) }, on: { value: new Float32Array(layers) } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp sampler2DArray;uniform sampler2DArray t;uniform mat3 M[N];uniform float on[N];out vec4 o;void main(){vec3 c=vec3(0.);ivec2 p=ivec2(gl_FragCoord.xy);for(int i=0;i<N;i++){if(on[i]<.5)continue;vec3 v=texelFetch(t,ivec3(p,i),0).rgb;c+=M[i]*(v*v*v);}o=vec4(c,1.);}' });
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m), cam = new THREE.Camera, sc = new THREE.Scene; tri.frustumCulled = false; sc.add(tri); let done = 0;
  let told = 0; const mix = (cur, amb) => { for (let l = 0; l < layers; l++) { const e = m.uniforms.M.value[l].elements; let s = 0; for (let k = 0; k < 3; k++) { const i = l * 3 + k, r = meta.range[i] || 0; for (let j = 0; j < 3; j++) { e[k * 3 + j] = i < cur.length ? cur[i][j] * r : i === meta.ao ? amb * PAL_AMB[j] : 0; s += e[k * 3 + j]; } } m.uniforms.on.value[l] = s > .002 ? 1 : 0; } const p = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(p); }; mix.fresh = () => ready === layers && !told ? (told = 1, true) : false; return mix;
}
// Many lamps, few texels each: lamps that never meet share a channel, a second map says whose light a texel holds. 16 bytes a texel however many lamps there are.
function makeMixer2(renderer, meta, atlas, U) {
  const { w, h } = meta, L = 2, mk = () => { const d = new Uint8Array(w * h * 4 * L), t = new THREE.DataArrayTexture(d, w, h, L); t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; return [d, t]; }, [dv, tv] = mk(), [di, ti] = mk(); let ready = 0, told = 0; const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }); U.tLM.value = rt.texture;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), raw = honest() ? null : [], done = () => { if (++ready < 8) return; if (raw) { if (raw.filter(Boolean).length === 8) { m.uniforms.tv.value = unpackOnCard(renderer, w, h, raw.slice(0, 4)); m.uniforms.ti.value = unpackOnCard(renderer, w, h, raw.slice(4)); } } else tv.needsUpdate = ti.needsUpdate = true; }, load = (n, type, data, first) => pending.push(new Promise(r => { const im = new Image(); im.onload = () => { if (raw) raw[first / 2 + (data === di ? 4 : 0)] = im; else for (let k = 0; k < 2; k++) { x.drawImage(im, 0, -k * h); const s = x.getImageData(0, 0, w, h).data, ch = first + k; for (let i = 0, o = (ch >> 2) * w * h * 4 + (ch & 3), n = w * h * 4; i < n; i += 4) data[o + i] = s[i]; } done(); r(); }; im.onerror = () => { console.warn('bad lightmap ' + n); done(); r(); }; im.src = URL.createObjectURL(new Blob([buf('lm/' + n)], { type })); }));
  for (let f = 0; f < 4; f++) { load(`v${f}.jpg`, 'image/jpeg', dv, f * 2); load(`i${f}.png`, 'image/png', di, f * 2); }
  const N = meta.n + 1, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, defines: { N }, uniforms: { tv: { value: tv }, ti: { value: ti }, C: { value: Array.from({ length: N }, () => new V3) }, A: { value: new V3 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp sampler2DArray;uniform sampler2DArray tv,ti;uniform vec3 C[N];uniform vec3 A;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(tv,ivec3(p,0),0),b=texelFetch(tv,ivec3(p,1),0);ivec4 i=ivec4(texelFetch(ti,ivec3(p,0),0)*255.+.5),j=ivec4(texelFetch(ti,ivec3(p,1),0)*255.+.5);a*=a*a;b*=b*b;o=vec4(C[i.x]*a.x+C[i.y]*a.y+C[i.z]*a.z+C[i.w]*a.w+C[j.x]*b.x+C[j.y]*b.y+C[j.z]*b.z+A*b.w,1.);}' });
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m), cam = new THREE.Camera, sc = new THREE.Scene; tri.frustumCulled = false; sc.add(tri);
  const mix = (cur, amb) => { cur.forEach((q, i) => m.uniforms.C.value[i].set(...q).multiplyScalar(meta.range[i])); m.uniforms.A.value.set(...PAL_AMB).multiplyScalar(amb); const p = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(p); }; mix.fresh = () => ready === 8 && !told ? (told = 1, true) : false; return mix;
}
export const pending = []; export const lightingReady = () => Promise.all(pending);
