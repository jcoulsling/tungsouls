// Pigs, dogs and the biter (Beasts API, CONTRACT part 2). Notes: notes/animation.md
// Bodies: Microsoft Rocketbox photo-textured animals (MIT); biter: Polyfork orb weaver, re-proportioned (CC BY 4.0).
// Gaits are footfall-driven: every foot is a world-space plant, so nothing can slide. Infection is per-bone stretch written
// straight into the bone matrices, plus a second photo hide that spreads out from the bite.
import * as THREE from 'three';
import { glb } from './assets.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, TAU = PI * 2, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), ONE = new V3(1, 1, 1);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), fr = x => x - Math.floor(x);
const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; }, spring = (o, to, w, z, dt) => { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { o.v += ((to - o.x) * w * w - 2 * z * w * o.v) * h; o.x += o.v * h; } return o.x; };
let seed = 91; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
const v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), q0 = new Q4(), q1 = new Q4(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4();
const noise = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 4.1) * .2;

/* ---------- skin: healthy photo hide -> infected photo hide, spreading from the bite; ember eyes ---------- */
function hide(src, U) {
  const m = src.clone(), inf = m.emissiveMap; m.emissiveMap = null; m.emissive = new THREE.Color(0); m.metalnessMap = null; m.metalness = 0; if (!inf) return m; inf.colorSpace = THREE.SRGBColorSpace; inf.needsUpdate = true; for (const t of [m.map, m.normalMap, m.roughnessMap, inf]) t.anisotropy = 4;
  m.onBeforeCompile = s => {
    s.uniforms.tInf = { value: inf }; s.uniforms.uInf = U.inf; s.uniforms.uGlow = U.glow; s.uniforms.uWet = U.wet;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tInf;uniform float uInf,uGlow,uWet;float gInf,gEye;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {vec3 dt=texture2D(roughnessMap,vRoughnessMapUv).rgb;vec3 ic=texture2D(tInf,vMapUv).rgb;gEye=smoothstep(.14,.95,dt.r);
        float fr=uInf*1.5-dt.b;float lead=smoothstep(.0,.16,fr);gInf=smoothstep(.14,.46,fr);
        float vein=1.-smoothstep(.035,.16,dot(ic,vec3(.4,.35,.25))/(dot(diffuseColor.rgb,vec3(.4,.35,.25))+.06));
        diffuseColor.rgb*=1.-.8*vein*lead*(1.-gInf);diffuseColor.rgb=mix(diffuseColor.rgb,ic,gInf);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,roughnessFactor*uWet,gInf);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float e=gEye*uGlow;float core=smoothstep(.45,1.,gEye);totalEmissiveRadiance+=e*mix(vec3(2.6,.17,.02),vec3(15.,4.2,.7),core*core);}`);
  }; m.customProgramCacheKey = () => 'beasthide'; return m;
}

/* ---------- rig in model space, faces +Z, left +X ---------- */
class Rig {
  constructor(g) {
    this.b = []; this.par = []; let root; g.traverse(o => { if (o.isBone && !o.parent?.isBone) root = o; if (o.isMesh) this.mesh = o; }); const add = (o, p) => { const i = this.b.length; this.b.push(o); this.par.push(p); for (const c of o.children) if (c.isBone) add(c, i); }; add(root, -1); const n = this.n = this.b.length; this.i = {}; this.b.forEach((o, i) => { this.i[o.name] = i; o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; });
    this.p0 = this.b.map(o => o.position.clone()); this.r0 = this.b.map(o => o.quaternion.clone()); this.lq = this.r0.map(q => q.clone()); this.S = this.b.map(() => new V3(1, 1, 1)); this.mp = this.b.map(() => new V3()); this.mq = this.b.map(() => new Q4()); this.base = new V3().copy(this.p0[0]); this.fk(0); this.rp = this.mp.map(p => p.clone()); this.rq = this.mq.map(q => q.clone());
    this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    // which local axis of each bone is sideways, along, up
    this.ax = this.b.map((o, i) => { const kids = this.par.map((p, k) => p === i ? k : -1).filter(k => k >= 0), side = [X, Y, Z].map(a => Math.abs(a.clone().applyQuaternion(this.rq[i]).x)); const s = side.indexOf(Math.max(...side)); const al = [0, 1, 2].filter(k => k !== s); let a = 0; if (kids.length && this.p0[kids[0]].length() > .01) { const d = this.p0[kids[0]].toArray().map(Math.abs); a = d[al[0]] > d[al[1]] ? al[0] : al[1]; } else a = al[0]; return [a, al.find(k => k !== a), s]; });
  }
  scale(i, along, up, side) { const s = [1, 1, 1], a = this.ax[i]; s[a[0]] = along; s[a[1]] = up; s[a[2]] = side; this.S[i].set(...s); }
  fk(r = 0) { const { par, p0, lq, mp, mq, S, n } = this; for (let i = r; i < n; i++) { const p = par[i]; if (i > r && p < r) break; if (p < 0) { mp[i].copy(this.base); mq[i].copy(lq[i]); } else { mp[i].copy(p0[i]).multiply(S[p]).applyQuaternion(mq[p]).add(mp[p]); mq[i].copy(mq[p]).multiply(lq[i]); } } }
  setM(i, q) { const p = this.par[i]; if (p < 0) this.lq[i].copy(q); else this.lq[i].copy(this.mq[p]).invert().multiply(q); this.fk(i); }
  rot(i, ax, a) { if (i === undefined || !a) return; q0.setFromAxisAngle(ax, a).multiply(this.mq[i]); this.setM(i, q1.copy(q0)); }
  aim(i, from, to) { q0.setFromUnitVectors(v3.copy(from).normalize(), v4.copy(to).normalize()).multiply(this.mq[i]); this.setM(i, q1.copy(q0)); }
  len(c) { return v0.copy(this.p0[c]).multiply(this.S[this.par[c]]).length(); }
  ik(a, b, c, T, pole) { const A = this.mp[a], L1 = this.len(b), L2 = this.len(c), d = new V3().copy(T).sub(A), D = d.length(), L = clamp(D, Math.abs(L1 - L2) + 1e-3, (L1 + L2) * .999); d.divideScalar(D || 1); const p = new V3().copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), ca = clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca), K = new V3().copy(A).addScaledVector(d, L1 * ca).addScaledVector(p, L1 * sa), E = new V3().copy(A).addScaledVector(d, L); this.aim(a, v2.copy(this.mp[b]).sub(A), K.clone().sub(A)); this.aim(b, v2.copy(this.mp[c]).sub(this.mp[b]), E.sub(this.mp[b])); return D - L; }
  reset() { for (let i = 0; i < this.n; i++) this.lq[i].copy(this.r0[i]); }
  write(world) { for (let i = 0; i < this.n; i++) { m0.compose(this.mp[i], this.mq[i], this.S[i]); this.b[i].matrixWorld.multiplyMatrices(world, m0); } }
}

/* ---------- feet: phase clock while moving, single corrective steps while standing. World-space plants. ---------- */
class Feet {
  constructor(n) { this.f = Array.from({ length: n }, () => ({ W: new V3(), A: new V3(), up: 0, u: 0, on: true, st: 0, y: 0, yaw: 0, ay: 0 })); this.ph = 0; this.off = null; this.first = true; }
  // homes: model-space rest points; g: {L stride, duty, off[], h lift}
  step(dt, pos, yaw, v, yr, homes, g, still, thr, cb) {
    const c = Math.cos(yaw + PI), s = Math.sin(yaw + PI), w = (p, o, x = pos.x, z = pos.z, C = c, S = s) => o.set(p.x * C + p.z * S + x, 0, -p.x * S + p.z * C + z), fx = -Math.sin(yaw), fz = -Math.cos(yaw); this.off ||= g.off.slice(); g.off.forEach((o, i) => { let d = o - this.off[i]; d -= Math.round(d); this.off[i] += d * (1 - Math.exp(-5 * dt)); });
    const av = Math.max(Math.abs(v), Math.abs(yr) * .35), F = av / g.L; if (!still) this.ph += F * dt;
    this.f.forEach((f, i) => {
      if (this.first) { w(homes[i], f.W); f.on = true; f.u = f.st = f.y = 0; f.yaw = yaw; }
      if (still) {
        if (!f.on && f.st <= 0) { f.st = .001 + f.u * .5; f.A.copy(f.on0 || f.W); }
        if (f.st > 0) { f.st = Math.min(1, f.st + dt / g.t); const u = f.st, e = u * u * (3 - 2 * u); w(homes[i], v1); f.W.lerpVectors(f.A, v1, e); f.y = Math.sin(PI * u) * g.h * .6; f.yaw = f.ay + wrap(yaw - f.ay) * e; f.u = u; if (u >= 1) { f.st = 0; f.on = true; f.y = 0; f.u = 0; cb && cb(i, 'walk'); } }
        else { w(homes[i], v1); const d = v1.distanceTo(f.W), busy = this.f.some((o, k) => k !== i && o.st > 0 && (k + i) % 3 !== 0); if ((d > thr || Math.abs(wrap(yaw - f.yaw)) > .5) && !busy) { f.st = .001; f.A.copy(f.W); f.ay = f.yaw; f.on = false; } }
        return;
      }
      f.st = 0; const p = fr(this.ph + this.off[i]);
      w(homes[i], v1); const far = f.on && v1.distanceTo(f.W) > (g.max || .4) && p > .12;
      if (p < g.duty && far) { f.on = false; f.A.copy(f.W); f.ay = f.yaw; f.on0 = f.A; f.late = 1; }
      if (p < g.duty && (f.on || p < g.duty * .5) && !(f.late && p > .3)) { f.late = 0; if (!f.on) { f.on = true; f.y = 0; f.u = 0; cb && cb(i, Math.abs(v) > 1.8 ? 'run' : 'walk'); } }
      else { if (f.on) { f.on = false; f.A.copy(f.W); f.ay = f.yaw; f.on0 = f.A; } const u = Math.max(p < g.duty ? .02 : 0, (p - g.duty) / (1 - g.duty)), rem = (1 - u) * (1 - g.duty) / F, half = g.duty / F * .5, ta = rem + half, ny = yaw + yr * ta * .8, C = Math.cos(ny + PI), S = Math.sin(ny + PI); w(homes[i], v1, pos.x + fx * v * ta, pos.z + fz * v * ta, C, S); const e = ss(0, 1, u) * .92 + u * .08; f.W.lerpVectors(f.A, v1, e); f.y = Math.sin(PI * Math.pow(u, .85)) * g.h; f.u = u; f.yaw = f.ay + wrap(ny - f.ay) * e; }
    }); this.first = false;
  }
}

/* ---------- species ---------- */
// infection stretch per bone: [along, up, side]
const SPEC = {
  pig: { sound: 'pig', L: [.40, .34], lift: .07, sway: 1, hip: .5, tailUp: .3,
    // still a pig first: deep barrel and shoulders, bigger head, legs only a quarter longer. Wrong second: pinched loin, humped shoulders, thin shanks
    inf: { Pelvis: [1, .96, .92], Spine: [1.02, .90, .86], Spine1: [1.03, 1.02, .98], Spine2: [1.02, 1.20, 1.10], Neck: [1.06, 1.08, .98], Neck1: [1.10, 1.06, .98], Head: [1.20, 1.16, 1.12], Jaw: [1.22, 1.12, 1.08], Ear: [1.08, 1, .95], Clav: [1, 1, 1], Arm: [1.10, .95, .95], Fore: [1.30, .84, .84], Hand: [1.30, .88, .88], Toe: [1.05, 1.1, 1.05], Thigh: [1.10, .96, .92], Calf: [1.30, .84, .82], Foot: [1.30, .88, .88], Toe0: [1.05, 1.1, 1.05], Tail: [1.2, .8, .8] } },
  husky: { sound: 'dog', L: [.52, .32], lift: .09, sway: .6, tailUp: 0,
    inf: { Pelvis: [1, .80, .74], Spine: [1.06, .64, .62], Spine1: [1.06, .70, .70], Spine2: [1.0, 1.02, .90], Neck: [1.2, .8, .76], Neck1: [1.42, .72, .70], Neck2: [1.42, .72, .72], Head: [1.10, .94, .86], Jaw: [1.12, 1, .9], Ear: [1.18, .8, 1], Arm: [1.22, .8, .8], Fore: [1.46, .72, .72], Hand: [1.4, .82, .82], Toe: [1.16, 1, 1], Thigh: [1.22, .80, .74], Calf: [1.42, .72, .70], Foot: [1.42, .76, .76], Toe0: [1.16, 1, 1], Tail: [1.1, .55, .55], Tail1: [1.2, .5, .5], Tail2: [1.2, .5, .5], Tail3: [1.2, .5, .5] } },
  xolo: { sound: 'dog', L: [.44, .33], lift: .07, sway: .7, tailUp: 0,
    inf: { Pelvis: [1, .82, .74], Spine: [1.10, .66, .64], Spine1: [1.10, .72, .70], Spine2: [1.02, 1.0, .88], Neck: [1.15, .80, .72], Neck1: [1.55, .70, .66], Neck2: [1.55, .72, .70], Head: [1.06, .98, .90], Jaw: [1.16, 1, .92], Ear: [1.45, .8, .9], Arm: [1.5, .74, .74], Fore: [2.0, .66, .66], Hand: [1.75, .76, .76], Toe: [1.2, 1, 1], Thigh: [1.45, .74, .70], Calf: [1.9, .66, .64], Foot: [1.75, .72, .72], Toe0: [1.2, 1, 1], Tail: [1.2, .6, .6], Tail1: [1.3, .5, .5], Tail2: [1.3, .5, .5], Tail3: [1.3, .5, .5] } },
};
//          neck  head  crouch arch  roll  jaw   ears  tail  trem  sway  (healthy)          (added when infected)
const POSE = {
  idle: { neck: .10, head: .05, crouch: 0, arch: 0, jaw: 0, ear: 0, tail: 0, tr: 0 }, wander: { neck: .14, head: .06, crouch: 0, arch: 0, jaw: 0, ear: 0, tail: 0, tr: 0 },
  penned: { neck: .34, head: .12, crouch: 0, arch: 0, jaw: .06, ear: .1, tail: .2, tr: 0 }, afraid: { neck: .30, head: -.10, crouch: .13, arch: .16, jaw: .05, ear: 1, tail: -1, tr: 1 },
  turning: { neck: .1, head: 0, crouch: .02, arch: .10, jaw: .1, ear: .3, tail: 0, tr: .4 }, search: { neck: .52, head: .12, crouch: .06, arch: .12, jaw: .3, ear: .5, tail: 0, tr: 0 },
  stalk: { neck: .22, head: 0, crouch: .03, arch: .16, jaw: .22, ear: .8, tail: 0, tr: 0 }, chase: { neck: .02, head: -.05, crouch: .07, arch: .05, jaw: .62, ear: 1, tail: .5, tr: 0 },
  eat: { neck: 1.12, head: .34, crouch: .24, arch: .30, jaw: .35, ear: .6, tail: 0, tr: 0 }, stun: { neck: .45, head: .35, crouch: .20, arch: .1, jaw: .3, ear: .6, tail: -.4, tr: .7 }, pound: { neck: .06, head: 0, crouch: .02, arch: .1, jaw: .5, ear: 1, tail: .3, tr: 0 }, burst: { neck: .2, head: .2, crouch: .05, arch: 0, jaw: .8, ear: 1, tail: .6, tr: 0 }, catch: { neck: -.05, head: -.05, crouch: .04, arch: .1, jaw: 1, ear: 1, tail: .4, tr: 0 },
};
const PK = Object.keys(POSE.idle);

function Animal(kind, gltfScene) {
  const D = SPEC[kind], root = new THREE.Group(), inn = new THREE.Group(); inn.rotation.y = PI; root.add(inn); inn.add(gltfScene); const R = new Rig(gltfScene), I = R.i, U = { inf: { value: 0 }, glow: { value: 0 }, wet: { value: .8 } }; R.mesh.material = hide(R.mesh.material, U);
  const eyes = (R.mesh.userData.eyes || gltfScene.userData.eyes || []).filter(Boolean).map(e => new V3(...e).sub(R.rp[I.Head]).applyQuaternion(R.rq[I.Head].clone().invert())); const steps = [];
  const side = s => ({ th: I[s + '_Thigh'], ca: I[s + '_Calf'], fo: I[s + '_Foot'], to: I[s + '_Toe0'] }), fro = s => ({ th: I[s + '_Arm'], ca: I[s + '_Fore'], fo: I[s + '_Hand'], to: I[s + '_Toe'], front: true }); const legs = [side('L'), fro('L'), side('R'), fro('R')]; // LH LF RH RF
  for (const l of legs) { l.h = R.rp[l.to].clone(); l.y0 = l.h.y; l.dir = R.rp[l.to].clone().sub(R.rp[l.fo]).normalize(); const a = R.rp[l.th], c = R.rp[l.fo], k = R.rp[l.ca].clone(), d = c.clone().sub(a).normalize(); k.sub(a); l.pole = k.addScaledVector(d, -k.dot(d)).normalize(); l.reach = a.y; }
  // real sole points of each foot, so the hoof (not the joint) is what stands on the floor
  { const g = R.mesh.geometry.attributes, sb = R.mesh.skeleton.bones; for (const l of legs) { const J = sb.indexOf(R.b[l.to]); const c = [], all = []; for (let i = 0; i < g.position.count; i++) if (g.position.getY(i) < .09) { let w = 0; for (let k = 0; k < 4; k++) if (g.skinIndex.getComponent(i, k) === J) w += g.skinWeight.getComponent(i, k); if (w > .6) { const q = new V3().fromBufferAttribute(g.position, i); all.push(q); if (q.y < .03) c.push(q); } } c.sort((a, b) => a.y - b.y); all.sort((a, b) => a.z - b.z); const ends = [...all.slice(0, 5), ...all.slice(-8)]; l.sole = [...c.filter((p, i) => i < 5 || i % Math.ceil(c.length / 10) === 0), ...ends].filter((p, i, A) => A.indexOf(p) === i).map(p => p.sub(R.rp[l.to]).applyQuaternion(R.rq[l.to].clone().invert())); } }
  const neck = ['Neck', 'Neck1', 'Neck2'].map(n => I[n]).filter(i => i !== undefined), hf = new V3(0, 0, 1).applyQuaternion(R.rq[I.Head].clone().invert()), tail = ['Tail', 'Tail1', 'Tail2', 'Tail3'].map(n => I[n]).filter(i => i !== undefined);
  // stretch table resolved per bone, each bone gives way at its own moment
  const ST = R.b.map((o, i) => { const n = o.name.replace(/^[LR]_/, '').replace(/_[LR]$/, ''), s = D.inf[n] || [1, 1, 1]; return { s, d: /Head|Jaw|Ear/.test(n) ? .5 : /Neck/.test(n) ? .32 : /Toe/.test(n) ? .3 : rr(.12, .45), p: rr(0, 9) }; });
  const F = new Feet(4), P = {}; for (const k of PK) P[k] = 0; const S = { t: 0, first: true, lk: 0, hy: { x: 0, v: 0 }, hp: { x: 0, v: 0 }, hr: { x: 0, v: 0 }, sn: 0, gy: 0, gp: 0, vs: 0, acc: 0, yr: 0, py: 0, fl: 0, saw: false, blink: 2, glow: 0, hold: 0, hu: 1, tw: 0, twT: 1, twy: 0, twr: 0, mode: 'idle', mt: 0, drop: 0, side: rnd() < .5 ? 1 : -1, br: rr(0, 6), lt: 0, l0: 0, l1: 0, pit: 0, gal: 0 };
  const hold = [I.Spine, I.Spine1, I.Spine2, ...neck, I.Head, I.Jaw, I.Ear_L, I.Ear_R].filter(i => i !== undefined), hA = hold.map(() => new Q4()), hB = hold.map(() => new Q4());
  let pos = new V3(), yaw = 0; const size = { len: 1, h: 1, w: .4 }; { const b = new THREE.Box3().setFromBufferAttribute(R.mesh.geometry.attributes.position); size.len = b.max.z - b.min.z; size.h = b.max.y; size.w = b.max.x - b.min.x; }
  const w2m = (p, o) => { const s = Math.sin(yaw + PI), c = Math.cos(yaw + PI), x = p.x - pos.x, z = p.z - pos.z; return o.set(x * c - z * s, p.y - pos.y, x * s + z * c); };
  function update(dt, s) {
    dt = Math.min(dt, .1); S.t += dt; const t = S.t, v = s.speed || 0, av = Math.abs(v), inf = clamp(s.infect || 0, 0, 1), mode = s.mode || 'idle'; if (!S.first && pos.distanceToSquared(s.pos) > 2.2) reset(); if (mode !== S.mode) { S.mode = mode; S.mt = 0; } S.mt += dt; const first = S.first;
    const yr = first || !dt ? 0 : clamp(wrap(s.yaw - yaw) / dt, -5, 5); const py = pos.y; pos.copy(s.pos); const gr = s.ground; if (gr && !first) pos.y = damp(py, s.pos.y, 25, dt); let sl = 0; if (gr) { const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), g = d => gr(pos.x + fx * d, pos.z + fz * d); sl = (g(.45) + g(.6) + g(.75) - g(-.45) - g(-.6) - g(-.75)) / 3.6; } S.sl = first ? sl : damp(S.sl || 0, sl, 9, dt); yaw = s.yaw; S.yr = damp(S.yr, yr, 12, dt); S.acc = damp(S.acc, dt ? clamp((v - S.vs) / dt, -9, 9) : 0, 9, dt); S.vs = v; root.position.copy(pos); root.rotation.y = s.yaw; root.updateWorldMatrix(true, true);
    const T = POSE[mode] || POSE.idle; for (const k of PK) P[k] = first ? T[k] : damp(P[k], T[k], mode === 'catch' ? 16 : 5, dt); const sick = ss(.35, .9, inf);
    /* convulsion while turning, then dead still, then the look */
    const conv = mode === 'turning' ? ss(.03, .16, inf) * (1 - ss(.70, .80, inf)) : 0, dead = mode === 'turning' ? ss(.76, .82, inf) : 0, bt = Math.floor(t * 11 + noise(t * 3, 2)), kick = conv * (.35 + .65 * Math.abs(Math.sin(bt * 78.233)));
    for (let i = 0; i < R.n; i++) { const e = ST[i], k = ss(e.d - .12, e.d + .34, inf), o = k + conv * .22 * Math.sin(t * 23 + e.p) * ss(0, .3, inf) + (k > 0 && k < 1 ? Math.sin(k * PI) * .25 : 0); R.scale(i, lerp(1, e.s[0], o), lerp(1, e.s[1], k), lerp(1, e.s[2], k)); }
    R.reset();
    /* stance heights follow the stretched legs */
    const lh = legs[0], lf = legs[1], ext = l => { const a = R.len(l.ca) + R.len(l.fo) + R.len(l.to), b = R.p0[l.ca].length() + R.p0[l.fo].length() + R.p0[l.to].length(); return a / b; }, eh = ext(lh), ef = ext(lf); const hipY = lh.y0 + (R.rp[lh.th].y - lh.y0) * eh, shY = lf.y0 + (R.rp[lf.th].y - lf.y0) * ef;
    const go = ss(.05, .3, av), run = ss(1.7, 2.3, av), ph = F.ph * TAU; S.gal = damp(S.gal, run, 6, dt); const gal = S.gal, br = S.br += dt * (1.6 + gal * 5 + P.tr * 5 + sick * .8 * (mode === 'stalk' ? 0 : 1)), breath = Math.sin(br) * .5 + .5;
    R.base.set(R.p0[0].x + D.sway * .012 * Math.sin(ph) * go * (1 - gal), hipY, R.p0[0].z * lerp(1, 1.05, inf)); const len = R.rp[lf.th].z - R.rp[lh.th].z, drop = P.crouch * hipY * (mode === 'chase' ? sick : 1);
    let pitch = -Math.atan2((shY - R.rp[lf.th].y) - (hipY - R.rp[lh.th].y), len) * .85 + gal * .085 * Math.sin(ph + 1.1) + S.acc * -.012 + (mode === 'afraid' ? -.10 : 0) + (mode === 'eat' ? .24 : 0) + (mode === 'stun' ? .10 : 0) + kick * .16 * Math.sin(bt * 3.1); pitch -= Math.atan(S.sl); S.pit = damp(S.pit, pitch, 14, dt); R.base.y -= S.sl * len * .5; if (first) S.pit = pitch;
    R.base.y -= drop + gal * .020 * Math.cos(ph * 1 + .4) - (1 - gal) * go * .006 * Math.cos(ph * 2) + sick * .015 * hipY; R.base.y += gal * -.015;
    R.fk(0); R.rot(0, X, S.pit); R.rot(0, Z, (1 - gal) * go * .035 * D.sway * Math.sin(ph) + sick * .045 * S.side * (1 - gal) + clamp(S.yr * v * -.02, -.12, .12) + kick * .12 * Math.sin(bt * 1.7)); R.rot(0, Y, (1 - gal) * go * .04 * Math.sin(ph + .6));
    // shoulders must stay over the front feet: shift so the trunk keeps its length centre
    { const d = R.mp[lf.th].z + R.mp[lh.th].z - (R.rp[lf.th].z + R.rp[lh.th].z); R.base.z -= d * .5; R.fk(0); }
    const hit = mode === 'pound' ? clamp(s.hit || 0, 0, 1) : 0; if (hit > .01) { R.base.z += .16 * hit * hit; R.base.y -= .03 * hit; R.fk(0); } if (mode === 'burst') { const u = clamp(S.mt / .8, 0, 1); R.base.y += Math.sin(PI * u) * .34 * hipY; R.fk(0); R.rot(0, X, -.38 * Math.cos(PI * u) * Math.sin(PI * Math.min(1, u * 1.2))); }
    if (mode === 'eat') { const tug = Math.max(0, Math.sin(t * 5.1)) * ss(-.2, .5, Math.sin(t * .9)); R.rot(0, Z, .05 * Math.sin(t * 2.55) * tug); R.base.z -= .035 * tug; R.base.y += .015 * tug; R.fk(0); }
    const tr = P.tr * (1 - sick * .3) * .012 + conv * .02, flex = P.arch * (.3 + .7 * Math.max(sick, mode === 'afraid' ? 1 : 0)) + gal * .15 * Math.sin(ph - .5) + breath * .012, SP = [I.Spine, I.Spine1, I.Spine2];
    SP.forEach((b, i) => { R.rot(b, X, [-.9, -.1, 1.0][i] * flex + tr * Math.sin(t * 41 + i * 2) + kick * .10 * Math.sin(bt * (2.3 + i))); R.rot(b, Y, clamp(S.yr * .10, -.22, .22) + (1 - gal) * go * -.03 * Math.sin(ph) + sick * .05 * S.side * (i - 1) + kick * .20 * Math.sin(bt * (1.3 + i) + 2)); });
    /* feet */
    const spread = (mode === 'stun' ? .05 : 0) + sick * .018 + (mode === 'eat' ? .03 : 0), homes = legs.map((l, i) => new V3(l.h.x + Math.sign(l.h.x) * spread, 0, l.h.z * lerp(1, 1.06, inf) + (l.front ? (mode === 'eat' ? .07 : mode === 'afraid' ? .08 : 0) : (mode === 'chase' ? -.02 : 0)) + (sick && !gal ? [.05, -.03, -.06, .04][i] * S.side * sick : 0))); const scaleL = lerp(1, (eh + ef) / 2, .55);
    const G = { L: (D.L[0] + D.L[1] * Math.min(av, 3.6)) * scaleL, duty: lerp(.66, .30, run), off: run > .5 ? [0, .56, .14, .70] : av > 1.45 ? [0, .5, .5, 0] : [0, .75, .5, .25], max: .36 * size.len * .5 + .12 * run, h: D.lift * lerp(.8, 1.95, run) * lerp(1, 1.25, sick), t: mode === 'afraid' ? .16 : .26 }; if (av > 1.45 && run < .5) G.duty = .45;
    const wantStill = av < .05 && Math.abs(S.yr) < .25; F.step(dt, pos, yaw, av < .05 ? 0 : v, S.yr, homes, G, wantStill, .085 * (mode === 'afraid' ? .6 : 1), (i, k) => { for (const c of steps) c(['LH', 'LF', 'RH', 'RF'][i], k); });
    if (conv > .1 && wantStill && rnd() < dt * 7 * conv) { const f = F.f[rnd() * 4 | 0]; if (f.on && f.st <= 0) { f.st = .001; f.A.copy(f.W); f.ay = f.yaw; f.on = false; } }
    /* body drops if a planted leg cannot reach */
    let need = 0; const tg = legs.map((l, i) => { const f = F.f[i], p = w2m(f.W, new V3()); const fp = f.on ? 0 : clamp(.85 * Math.sin(PI * f.u) * (l.front ? 1 : .8), 0, 1.1), fq = new Q4().setFromAxisAngle(Y, wrap(f.yaw - yaw)).multiply(q1.setFromAxisAngle(X, fp)).multiply(R.rq[l.to]); let lo = 9; for (const k of l.sole) lo = Math.min(lo, v1.copy(k).multiply(R.S[l.to]).applyQuaternion(fq).y); let gy = 0; if (gr) { const g = gr(f.W.x, f.W.z); f.g = f.g === undefined || first ? g : damp(f.g, g, f.on ? 45 : g > f.g ? 28 : 12, dt); gy = f.g - pos.y; } p.y = f.y - lo + .001 + gy; const th = f.on ? 0 : -(l.front ? .95 : .75) * Math.sin(PI * f.u) * lerp(.7, 1.15, gal) + .35 * ss(.7, 1, f.u) * (1 - f.u) * 4, late = f.on && !wantStill ? ss(.02, -.24, p.z - homes[i].z) * .45 : 0, d = l.dir.clone().applyAxisAngle(X, -(th) + late * .9 * (l.front ? 1 : .7)); const C = p.clone().addScaledVector(d, -R.len(l.to)); const mx = (R.len(l.ca) + R.len(l.fo)) * .992, H = R.mp[l.th], hh = Math.hypot(C.x - H.x, C.z - H.z); if (f.on) need = Math.max(need, H.y - C.y - Math.sqrt(Math.max(.001, mx * mx - hh * hh))); return { p, C, th, late, f, fq }; });
    S.drop = need > S.drop ? damp(S.drop, need, 40, dt) : damp(S.drop, Math.max(0, need), 8, dt); if (first) S.drop = need; const dd = Math.min((.16 + .22 * Math.min(1, Math.abs(S.sl) * 2.5)) * hipY, Math.max(S.drop, need)); if (dd > 0) { R.base.y -= dd; R.fk(0); }
    legs.forEach((l, i) => { const g = tg[i]; R.ik(l.th, l.ca, l.fo, g.C, l.pole); R.aim(l.fo, v2.copy(R.mp[l.to]).sub(R.mp[l.fo]).clone(), g.p.clone().sub(R.mp[l.fo])); R.setM(l.to, g.fq); });
    /* tail */
    tail.forEach((b, i) => { R.rot(b, X, -P.tail * .5 * (i ? .5 : 1) + (D.tailUp ? 0 : -.12 * sick)); R.rot(b, Y, (.10 + .22 * (1 - sick) * (mode === 'penned' || mode === 'wander' ? 1 : .3)) * Math.sin(t * (sick > .5 ? 1.1 : 7) - i * .9) * (mode === 'stalk' || dead ? .05 : 1)); });
    /* neck and head */
    const nk = P.neck + (mode === 'eat' ? .10 * Math.sin(t * 5.1) * ss(-.2, .5, Math.sin(t * .9)) : 0) + (1 - gal) * go * .035 * Math.sin(ph * 2) + gal * .07 * Math.sin(ph + .3) + (mode === 'pound' ? -.35 * (1 - ss(0, .5, s.hit || 0)) + .45 * (s.hit || 0) : 0); neck.forEach((b, i) => { R.rot(b, X, nk * (kind === 'pig' ? 1.1 : 1.5) / neck.length - sick * (mode === 'stalk' ? .25 : mode === 'idle' ? .10 : 0) / neck.length); R.rot(b, Y, kick * .35 * Math.sin(bt * 2.7 + i)); R.rot(b, Z, sick * .10 * S.side * (1 - gal)); });
    const hd = R.mp[I.Head]; let ly = 0, lp = -(P.neck * .9 + P.head) - .05, know = 0; if (s.look && mode !== 'eat' && !(mode === 'turning' && inf < .84)) { w2m(s.look, v0); ly = Math.atan2(v0.x - hd.x, v0.z - hd.z); lp = Math.atan2(v0.y - hd.y, Math.hypot(v0.x - hd.x, v0.z - hd.z)); know = Math.abs(ly) < 2.5 ? 1 : 0; ly = clamp(ly, -1.35 - sick * .35, 1.35 + sick * .35); lp = clamp(lp, -.9, .7); }
    if (!know) { if ((S.lt -= dt) < 0) { S.lt = rr(.8, 3) * (mode === 'afraid' ? .4 : 1); S.l0 = rr(-.7, .7); S.l1 = rr(-.12, .25); } ly = mode === 'search' ? Math.sin(t * 1.3) * .75 : mode === 'eat' ? .16 * Math.sin(t * 2.3) : mode === 'chase' ? 0 : S.l0 * (mode === 'penned' ? 1.1 : .7); lp += (mode === 'eat' || mode === 'search') ? .08 * Math.sin(t * 6) : S.l1; }
    // sick heads move in snaps and then freeze; healthy heads ease
    S.sn -= dt; if (first) { S.gy = ly; S.gp = lp; } if (sick > .5 && mode !== 'chase' && mode !== 'catch') { if (S.sn < 0 || Math.abs(wrap(ly - S.gy)) > .5) { S.gy = ly; S.gp = lp; S.sn = rr(.4, 1.5); } } else { S.gy = ly; S.gp = lp; } if (dead && inf < .9) { S.gy = .5 * S.side; S.gp = -.7; }
    S.twT -= dt * (.25 + sick * 1.2 + conv * 9); if (S.twT < 0) { S.twT = rr(.5, 3); S.tw = rr(.05, .1); S.twy = rr(-.6, .6); S.twr = rr(-.6, .6); } if (S.tw > 0) S.tw -= dt; const tk = S.tw > 0 ? (sick * .5 + conv) * (dead ? 0 : 1) * (mode === 'stalk' ? .4 : 1) : 0; const w = sick > .5 ? 24 : 7; spring(S.hy, S.gy, w, .75, dt); spring(S.hp, S.gp, w, .8, dt); spring(S.hr, sick * S.side * (mode === 'stalk' || mode === 'turning' ? .42 : mode === 'chase' ? .14 : .22), 5, .8, dt); if (first) { S.hy.x = ly; S.hp.x = lp; }
    { const f = v0.copy(hf).applyQuaternion(R.mq[I.Head]), cy = Math.atan2(f.x, f.z), cp = Math.asin(clamp(f.y, -1, 1)), dy = wrap(S.hy.x + S.twy * tk - cy), dp = S.hp.x - cp, chain = [...neck, I.Head]; chain.forEach((b, i) => { const k = b === I.Head ? .5 : .5 / neck.length, kp = b === I.Head ? .8 : .2 / neck.length; R.rot(b, Y, dy * k); const h = cy + dy * (i + 1) / chain.length; R.rot(b, v1.set(-Math.cos(h), 0, Math.sin(h)).clone(), dp * kp); R.rot(b, v1.set(Math.sin(h), 0, Math.cos(h)).clone(), (S.hr.x + S.twr * tk) * k + tr * Math.sin(t * 37)); }); }
    const jaw = P.jaw * lerp(.35, 1, sick) * .62 + sick * .10 + (mode === 'eat' ? .20 * Math.max(0, Math.sin(t * 7.3)) : 0) + (mode === 'penned' ? .05 * Math.max(0, Math.sin(t * 6)) : 0) + kick * .4 + (mode === 'chase' ? .16 * Math.sin(ph * 2 + .6) - .06 : 0); { v1.set(1, 0, 0).applyQuaternion(q0.copy(R.mq[I.Head]).multiply(q1.copy(R.rq[I.Head]).invert())); R.rot(I.Jaw, v1.clone(), clamp(jaw, 0, .85)); }
    for (const [b, sd] of [[I.Ear_L, 1], [I.Ear_R, -1]]) if (b !== undefined) { const fl = Math.sin(t * 13 + sd) * ss(.93, .97, Math.sin(t * .8 + sd * 2)) * (1 - sick) * .25; v1.set(1, 0, 0).applyQuaternion(q0.copy(R.mq[I.Head]).multiply(q1.copy(R.rq[I.Head]).invert())); const e = P.ear * lerp(.5, 1, sick) + sick * .25 * (sd === S.side ? 1 : .3); R.rot(b, v1.clone(), (kind === 'pig' ? -1.0 : kind === 'husky' ? -.95 : -.35) * e + fl); }
    /* held frames */
    const jit = sick * (mode === 'stalk' || dead ? 0 : mode === 'chase' ? .55 : .8); S.hold -= dt; if (S.hold <= 0 || first) { hold.forEach((b, i) => { hA[i].copy(hB[i]); hB[i].copy(R.lq[b]); }); S.hu = 0; S.hold = rnd() < .28 * jit ? rr(.09, .22) : .034; } S.hu = Math.min(1, S.hu + dt / .034); if (jit > .05 && !first) { hold.forEach((b, i) => R.lq[b].slerp(q0.slerpQuaternions(hA[i], hB[i], S.hu), jit)); R.fk(0); }
    /* skin and eyes */
    U.inf.value = inf; U.wet.value = lerp(1, .8, inf); S.blink -= dt; if (S.blink < -.1) S.blink = rr(2, 6); const saw = !!s.look && (mode === 'chase' || mode === 'stalk' || mode === 'catch' || (mode === 'turning' && inf > .86)); if (saw && !S.saw) S.fl = 1; S.saw = saw; S.fl = Math.max(0, S.fl - dt * .9); const lit = ss(.55, .8, inf) * (dead && inf < .86 ? .25 : 1), gl = lit * clamp((mode === 'chase' || mode === 'catch' ? .85 : mode === 'stalk' ? .62 : .5) + .07 * noise(t * 5, 1) + S.fl * .5, 0, 1.3) * (S.blink < 0 && mode !== 'stalk' ? .1 : 1); S.glow = damp(S.glow, gl, 18, dt); U.glow.value = S.glow; B.eyeGlow = clamp(S.glow, 0, 1);
    R.write(inn.matrixWorld); S.first = false;
  }
  function reset() { S.first = true; F.first = true; F.ph = 0; for (const k of ['hy', 'hp', 'hr']) { S[k].x = S[k].v = 0; } S.drop = 0; S.fl = 0; S.saw = false; S.glow = 0; S.vs = 0; S.acc = S.yr = 0; S.tw = 0; }
  const face = (p = new V3(), d = new V3()) => { m1.compose(R.mp[I.Head], R.mq[I.Head], R.S[I.Head]).premultiply(inn.matrixWorld); p.set(0, 0, 0); if (eyes.length) { for (const e of eyes) p.add(v0.copy(e).applyMatrix4(m1)); p.divideScalar(eyes.length); } else p.applyMatrix4(m1); d.copy(hf).applyQuaternion(R.mq[I.Head]).applyQuaternion(inn.getWorldQuaternion(q0)).normalize(); return { p, d }; };
  const B = { kind, root, update, reset, face, size, eyeGlow: 0, eyes: () => eyes.map(e => e.clone().applyMatrix4(m1.compose(R.mp[I.Head], R.mq[I.Head], R.S[I.Head]).premultiply(inn.matrixWorld))), onStep: c => steps.push(c), _R: R, _F: F, _S: S, _legs: legs }; return B;
}

/* ---------- the biter ---------- */
function Biter(scene) {
  const root = new THREE.Group(), inn = new THREE.Group(); inn.rotation.y = PI; root.add(inn); inn.add(scene); const R = new Rig(scene), I = R.i, U = { inf: { value: 0 }, glow: { value: 0 }, wet: { value: 1 } }; R.mesh.material = hide(R.mesh.material, U); R.mesh.material.envMapIntensity = 1.4; const steps = [], F = new Feet(8), S = { t: 0, first: true, by: 0, v: 0, lat: 0, dead: 0, hurt: 0, yr: 0, up: 0, mode: 'lurk', mt: 0, hd: 0, tp: 0 }, pos = new V3(); let yaw = 0;
  const legs = []; for (let k = 1; k <= 4; k++) for (const s of ['Left', 'Right']) { const h = I[`${s}Leg${k}Hip`], n = I[`${s}Leg${k}Knee`], t = I[`${s}Leg${k}Tip`]; const T = R.rp[t]; legs.push({ h, n, t, sd: s === 'Left' ? 1 : -1, k, home: new V3(T.x, 0, T.z), ty: T.y, off: ((k % 2) ^ (s === 'Left' ? 0 : 1)) * .5 + k * .035 }); }
  // tip bone: a claw straight down. its length is its rest height
  const w2m = (p, o) => { const s = Math.sin(yaw + PI), c = Math.cos(yaw + PI), x = p.x - pos.x, z = p.z - pos.z; return o.set(x * c - z * s, p.y, x * s + z * c); }; const by0 = R.p0[0].y; const box = new THREE.Box3().setFromBufferAttribute(R.mesh.geometry.attributes.position);
  function update(dt, s) {
    dt = Math.min(dt, .1); S.t += dt; const t = S.t, mode = s.mode || 'lurk', v = s.speed || 0; if (!S.first && pos.distanceToSquared(s.pos) > 1) reset(); if (mode !== S.mode) { S.mode = mode; S.mt = 0; } S.mt += dt; const first = S.first, yr = first || !dt ? 0 : clamp(wrap(s.yaw - yaw) / dt, -9, 9); pos.copy(s.pos); yaw = s.yaw; S.yr = damp(S.yr, yr, 14, dt); root.position.copy(s.pos); root.quaternion.setFromAxisAngle(Y, s.yaw); if (s.quat) root.quaternion.copy(s.quat); else if (mode === 'latch') { // belly on the flank, head up toward the shoulder (host yaw = yaw - 1.2, see sim onFlank)
      const p = s.yaw - 1.2, f = v0.set(-Math.sin(p), 0, -Math.cos(p)), r = v1.set(Math.cos(p), 0, -Math.sin(p)), hd = v2.copy(f).multiplyScalar(.55).add(v3.set(0, .83, 0)).normalize(), zz = hd.clone().negate(), xx = new V3().crossVectors(r, zz).normalize(); root.quaternion.setFromRotationMatrix(m1.makeBasis(xx, r, zz)); root.position.addScaledVector(r, .20).addScaledVector(f, .08); root.position.y -= .10; }
    root.updateWorldMatrix(true, true);
    const k = (n, to, r) => S[n] = first ? to : damp(S[n], to, r, dt); const lat = k('lat', mode === 'latch' ? 1 : 0, 9), dead = k('dead', mode === 'dead' ? 1 : 0, 5), hurt = k('hurt', mode === 'hurt' ? 1 : 0, 14), run = k('v', clamp(Math.abs(v) / 2.4, 0, 1.5), 12), lurk = k('up', mode === 'lurk' ? 1 : 0, 6);
    R.reset(); const still = Math.abs(v) < .05 && Math.abs(S.yr) < .4, ph = F.ph * TAU; R.base.copy(R.p0[0]); const bob = .006 * Math.sin(ph * 2) * run + .003 * Math.sin(t * 2.1), pulse = Math.max(0, Math.sin(t * 6.5)) * lat;
    R.base.y = by0 * (1 - .22 * run * .5 - .30 * lurk - .42 * lat) + bob * (1 - dead) - pulse * .010; R.base.z += lat * .02 * Math.sin(t * 6.5); R.fk(0); const roll = dead > .01 ? ss(0, .5, dead) * PI * .94 : 0;
    R.rot(0, X, -.10 * run + .16 * lurk + lat * .34 + pulse * .10 + hurt * .3 * Math.sin(t * 47) + .02 * Math.sin(ph)); R.rot(0, Y, .05 * Math.sin(ph) * run + hurt * .3 * Math.sin(t * 39)); if (roll) { R.rot(0, Z, roll); R.base.y = lerp(R.base.y, .115, ss(0, .6, dead)); R.fk(0); }
    // abdomen: swells while it feeds, drags while it runs
    const sw = 1 + lat * (.10 + .07 * Math.sin(t * 6.5 - .8)) + .015 * Math.sin(t * 3); R.S[I.Abdomen].set(sw, sw, 1 + (sw - 1) * .7); R.rot(I.Abdomen, X, .10 * Math.sin(ph * 2 + 1) * run - .20 * lat - .12 * lurk + dead * .25); R.rot(I.Abdomen, Y, -S.yr * .05 + .06 * Math.sin(ph) * run);
    for (const [n, sd] of [['Left', 1], ['Right', -1]]) { const b = I[n + 'Fang'], p = I[n + 'Pedipalp'], tap = (1 - lat) * (.2 * Math.sin(t * 9 + sd) * ss(.2, .6, Math.sin(t * 1.7 + sd * .6))); R.rot(b, X, -.30 * (1 - lat) * (.5 + .5 * Math.sin(t * 2.6)) + lat * (.15 + .4 * pulse)); R.rot(b, Y, sd * .12 * Math.sin(t * 3.1)); R.rot(p, X, tap - .25 * lurk); R.rot(p, Y, sd * (.12 + tap * .5)); }
    const gather = 1 - .16 * lurk; F.step(dt, pos, yaw, v, S.yr, legs.map((l, i) => new V3(l.home.x * gather, 0, l.home.z * gather + (l.k === 1 ? .015 * Math.sin(t * 4 + i) * lurk : 0))), { L: .13 + .085 * Math.min(4, Math.abs(v)), duty: .55, off: legs.map(l => l.off), h: .045, t: .09 }, still || dead > .1 || lat > .3, .03, (i, m) => { if (!(i % 2)) for (const c of steps) c(i, m); });
    legs.forEach((l, i) => {
      const f = F.f[i], T = w2m(f.W, new V3()); let y = l.ty * 1 + f.y, claw = new V3(0, -1, 0); T.y = y;
      if (l.k === 1 && lurk > .3 && dead < .1) { const q = ss(.3, .8, Math.sin(t * 1.9 + l.sd)) * lurk; T.y += q * .05; T.z += q * .02; } // tasting the air
      if (lat > .01) { // legs clamp round a flank: tips drive in and forward, close to the body
        const g = new V3(l.sd * (.135 - .012 * pulse), -.02 + (l.k === 1 ? .02 : 0), [0, .15, .075, -.03, -.12][l.k]); T.lerp(g, lat); claw.lerp(v1.set(-l.sd * .8, -.75, 0), lat).normalize(); }
      if (dead > .01) { const g = new V3(l.sd * .042, .21 + .012 * Math.sin(i * 2.1), R.mp[l.h].z * .55 + (l.k - 2.5) * -.012); T.lerp(g, ss(.15, 1, dead)); claw.lerp(v1.set(-l.sd * .5, -.4, 0), dead).normalize(); }
      if (hurt > .01) { T.x += l.sd * .05 * hurt * Math.sin(t * 31 + i * 1.7); T.y += .05 * hurt * Math.max(0, Math.sin(t * 27 + i * 2.3)); }
      const up = dead > .5 ? v2.set(l.sd * .9, .3, 0).clone() : v2.set(l.sd * .55, 1, 0).clone(); R.ik(l.h, l.n, l.t, T, up); q0.setFromUnitVectors(v3.set(0, -1, 0), claw); R.setM(l.t, q0.clone()); });
    R.write(inn.matrixWorld); S.first = false;
  }
  function reset() { S.first = true; F.first = true; S.yr = 0; }
  const face = (p = new V3(), d = new V3()) => { p.copy(R.mp[I.LeftFang]).add(R.mp[I.RightFang]).multiplyScalar(.5).applyMatrix4(inn.matrixWorld); d.set(0, 0, 1).applyQuaternion(R.mq[0]).applyQuaternion(inn.getWorldQuaternion(q0)); return { p, d }; };
  return { kind: 'biter', root, update, reset, face, eyeGlow: 0, eyes: () => [], size: { len: box.max.z - box.min.z, h: box.max.y, w: box.max.x - box.min.x }, onStep: c => steps.push(c), _R: R, _F: F, _S: S, _legs: legs };
}

/* skinned clone without SkeletonUtils: every beast needs its own bones */
function copy(src) { const map = new Map(), out = src.clone(true), a = [], b = []; src.traverse(o => a.push(o)); out.traverse(o => b.push(o)); a.forEach((o, i) => map.set(o, b[i])); a.forEach((o, i) => { if (o.isSkinnedMesh) { const m = b[i]; m.skeleton = new THREE.Skeleton(o.skeleton.bones.map(x => map.get(x)), o.skeleton.boneInverses.map(x => x.clone())); m.bindMatrix.copy(o.bindMatrix); m.bindMatrixInverse.copy(o.bindMatrixInverse); } }); return out; }
export async function makeBeasts(scene) {
  const K = ['pig', 'husky', 'xolo', 'biter'], G = {}; await Promise.all(K.map(k => glb(`mdl/bst_${k}.glb`).then(g => G[k] = g.scene)));
  return { make(kind) { if (!G[kind]) throw new Error('no beast ' + kind); const s = copy(G[kind]), b = kind === 'biter' ? Biter(s) : Animal(kind, s); b.root.name = 'beast_' + kind; scene.add(b.root); return b; } };
}
