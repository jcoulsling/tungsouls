import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAP } from './map.js';
import { glb } from './assets.js';
import { photo, skin, MATS } from './mats.js'; import { makeStairs } from './stairs.js';
const V = THREE.Vector3;
// box with uv in world metres on every face
export function wbox(x0, y0, z0, x1, y1, z1) { if (x1 < x0) [x0, x1] = [x1, x0];
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return wuv(g);
}
export function wuv(g) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; if (g.index) { return wuv(g.toNonIndexed()); }
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > .7) u.setXY(i, p.getX(i), p.getZ(i)); else if (ax > az) u.setXY(i, p.getZ(i) + (n.getX(i) > 0 ? 7.3 : 0), p.getY(i)); else u.setXY(i, p.getX(i) + (n.getZ(i) > 0 ? 3.1 : 0), p.getY(i)); } return g;
}
function column(x, z, s, h) { // square post with a 3 cm chamfer so its edges catch light
  const a = s / 2, c = .035, sh = new THREE.Shape([[-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c]].map(q => new THREE.Vector2(...q)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(x, 0, z); return wuv(g);
}
// painted level band: hand-rolled, chipped, on every wall and post
const stripe = c => { const q = new THREE.Color(c); return s => { s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb*=al;', `float sb=smoothstep(.985,1.,vWP.y+(tB.r-.5)*.03)*smoothstep(1.265,1.25,vWP.y+(tB.g-.5)*.03);sb*=smoothstep(.10,.34,tA.g+tB.g*.35)*(.82+tB.r*.3);al=mix(al,vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})*(.55+tA.g*.7),clamp(sb,0.,1.)*.9);diffuseColor.rgb*=al;`); }; };
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let sd = 7; const rnd = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };

// R paint lines, G standing water, B oil and tyre grime. Whole floor in one map.
function floorMask() {
  const S = Math.min(44, 4096 / (2 * MAP.size.x)), W = MAP.size.x * 2 * S, H = MAP.size.z * 2 * S, [c, x] = cvs(W, H), X = v => (v + MAP.size.x) * S, Y = v => (v + MAP.size.z) * S; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  x.fillStyle = '#f00'; const L = .11;
  for (const b of MAP.bays) { const w = (b.x1 - b.x0) / b.n; for (let i = 0; i <= b.n; i++) x.fillRect(X(b.x0 + w * i - L / 2), Y(b.z0 + .12), L * S, (b.z1 - b.z0 - .24) * S); if (b.z0 === 0) x.fillRect(X(b.x0), Y(-L / 2), (b.x1 - b.x0) * S, L * S); }
  for (const a of MAP.arrows) { x.save(); x.translate(X(a.x), Y(a.z)); x.rotate(a.r + (Math.abs(a.r) === Math.PI / 2 ? Math.PI : 0)); x.scale(S, S); x.fillRect(-.09, -.5, .18, 1.6); x.beginPath(); x.moveTo(0, -1.25); x.lineTo(.42, -.45); x.lineTo(-.42, -.45); x.fill(); x.restore(); }
  { const e = MAP.exit, hx = e.x === undefined ? MAP.size.x - 1.5 : e.x + (e.s < 0 ? .2 : -1.5); x.save(); for (let i = -3; i < 9; i++) { x.save(); x.beginPath(); x.rect(X(hx), Y(e.z - e.w / 2), 1.3 * S, e.w * S); x.clip(); x.translate(X(hx), Y(e.z - e.w / 2 + i * .62)); x.transform(1, .7, 0, 1, 0, 0); x.fillRect(0, 0, 2 * S, .26 * S); x.restore(); } x.restore(); }
  const blob = (px, pz, r, col, a) => { const n = 9; for (let i = 0; i < n; i++) { const q = rnd() * 6.283, d = rnd() * r * .75, rr = r * (.35 + rnd() * .5), gx = X(px + Math.cos(q) * d * 1.3), gz = Y(pz + Math.sin(q) * d), g = x.createRadialGradient(gx, gz, 0, gx, gz, rr * S); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.7, `rgba(${col},${a * .7})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(gx - rr * S, gz - rr * S, 2 * rr * S, 2 * rr * S); } };
  const pud = MAP.puddles || [[-19, 6.5, 1.9], [-13.5, 8.2, 2.3], [-5, 7.6, 1.8], [1.5, 10.4, 2.4], [9, 7.4, 1.9], [20.6, 4.5, 2.3], [19.6, -4.4, 1.9], [20.5, -10, 1.5], [10, -8.3, 2.5], [2, -10.6, 1.9], [-6.5, -7.4, 2.4], [-15.4, -9.9, 2], [-21, -4, 2.2], [-20.8, -15, 1.2], [6, -1.6, 1.5], [20, 14.3, 1.3], [-9, -2, 1.3]];
  for (const [a, b, r] of pud) blob(a, b, r, '0,255,0', .34);
  for (const b of MAP.bays) { const w = (b.x1 - b.x0) / b.n; for (let i = 0; i < b.n; i++) if (rnd() < .8) blob(b.x0 + w * (i + .5) + (rnd() - .5) * .3, (b.z0 + b.z1) / 2 + (rnd() - .5) * 1.4, .35 + rnd() * .4, '0,0,255', .13 + rnd() * .16); }
  x.fillStyle = 'rgba(0,0,255,.10)'; for (const [z, a, b] of MAP.tracks || [[-9, -22, 22], [9, -22, 22]]) for (const o of [-2.4, -.8, .8, 2.4]) { x.beginPath(); const at = (i, d) => { const px = a + (b - a) * i / 60; x.lineTo(X(px), Y(z + o * .8 + Math.sin(i * .35 + o) * .12 + d)); }; for (let i = 0; i <= 60; i++) at(i, -.12); for (let i = 60; i >= 0; i--) at(i, .12); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.flipY = false; t.name = 'floorMask'; return t;
}
function floorMaterial(mask) {
  const dmg = photo('floorB', 'concrete_floor_damaged_01');
  const m = photo('floor', 'concrete_floor_worn_001', { tile: 3, macro: .35, tint: '#e9e6df', rough: 1, extra: s => {
    Object.assign(s.uniforms, { tMask: { value: mask }, tDm: { value: dmg.map }, tDa: { value: dmg.roughnessMap }, uFs: { value: new THREE.Vector2(MAP.size.x, MAP.size.z) } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMask,tDm,tDa;uniform vec2 uFs;float gWet,gPnt;')
      .replace('diffuseColor.rgb*=al;', `vec2 fu=(vWP.xz+uFs)/(2.*uFs);vec3 mk=texture2D(tMask,fu).rgb;float in1=step(0.,fu.x)*step(fu.x,1.)*step(0.,fu.y)*step(fu.y,1.);mk*=in1;
        vec3 dm=texture2D(tDm,vMapUv*.55).rgb;float dl=dot(dm,vec3(.33)),da=texture2D(tDa,vMapUv*.55).r;
        al=al*(.72+dl*2.1)+dm*.10;
        gPnt=smoothstep(.25,.75,mk.r)*smoothstep(.02,.16,dl+tA.g*.35-.05)*smoothstep(.98,.55,texture2D(tDm,vMapUv*2.3).r*3.4);al=mix(al,vec3(.60,.58,.52)*(.55+tA.g*1.6),gPnt*.82);
        al*=1.-min(.72,mk.b*1.25);
        float hgt=tA.g*.5+dl*.9;gWet=smoothstep(.16,.42,mk.g-hgt*.22+.04);float damp=smoothstep(.02,.25,mk.g);al*=mix(1.,.42,max(damp*.75,gWet));diffuseColor.rgb*=al;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*.92,.035,gWet);roughnessFactor=mix(roughnessFactor,.42,(1.-gWet)*smoothstep(.02,.25,mk.g)*.8);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,gWet*.96));');
  } }); return m;
}
// stencilled bay tags and hazard paint on the posts
function decalTex(draw, w = 256, h = 256) { const [c, x] = cvs(w, h); draw(x, w, h); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = rnd() * .6; const r = rnd() * rnd() * 7; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, r, r * (.4 + rnd() * 2), rnd() * 3, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

const MODELS = { lift: 'lift', vending: 'vending', exting: 'exting', firedoor: 'firedoor', exitsign: 'exitsign', ticket: 'ticket', cone: 'cone', bin: 'bin', cart: 'cart', pipestack: 'pipe', cam: 'cam', meter: 'meter', shutter: 'shutter', fence: 'fence', strip: 'strip', toolbox: 'toolbox' };
export const smooth = (o, a = .7) => { o.traverse(m => { if (m.isMesh && !m.userData.sm) { m.geometry = toCreasedNormals(m.geometry, a); m.userData.sm = 1; } }); return o; };
const G = {}; async function model(n) { return (G[n] ||= (await glb(`mdl/${n}.glb`)).scene).clone(true); }

// fold a finished static model into one mesh per material: same picture, far fewer draw calls
function fold(root, into = root) {
  root.updateMatrixWorld(true); const inv = into.matrixWorld.clone().invert(), by = new Map(), M = new THREE.Matrix4(); root.traverse(m => { if (m.isMesh) (by.get(m.material) || by.set(m.material, []).get(m.material)).push(m); }); const out = [];
  for (const [mat, ms] of by) { const need = ['position', 'normal']; if (mat.vertexColors) need.push('color'); const gs = ms.map(m => { let g = m.geometry; g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!need.includes(k)) g.deleteAttribute(k); for (const k of need) { const a = g.attributes[k], n = k === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, n)); } M.multiplyMatrices(inv, m.matrixWorld); g.applyMatrix4(M); if (M.determinant() < 0) { for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let j = 0; j < a.itemSize; j++) { const t = a.getComponent(i, j); a.setComponent(i, j, a.getComponent(i + 1, j)); a.setComponent(i + 1, j, t); } } return g; }); const q = new THREE.Mesh(mergeGeometries(gs), mat); q.castShadow = !mat.transparent; q.receiveShadow = true; q.name = mat.name; out.push(q); }
  root.clear(); into.add(...out); return out;
}
export async function makeLevel(scene) {
  const root = new THREE.Group(); scene.add(root); const { size: { x: X, z: Z }, h: H, exit: E } = MAP, EX = E.x ?? X, es = E.s || 1, ex = d => EX + es * d, solidX = (a, z0, b, z1, h, o) => ({ x0: Math.min(a, b), z0, x1: Math.max(a, b), z1, h, ...o }), LK = MAP.look || {}, meshes = {}, solids = [], add = (n, g, m, o = {}) => { const q = new THREE.Mesh(g, m); q.name = n; q.castShadow = o.cast ?? true; q.receiveShadow = true; root.add(q); meshes[n] = q; return q; };
  await Promise.all([...Object.values(MODELS), 'car_wagon', 'car_sedan', 'car_coupe', 'car_van'].map(n => glb(`mdl/${n}.glb`).then(g => G[n] = g.scene)));
  // ---- floor, slab, walls
  const mask = floorMask(), fg = new THREE.PlaneGeometry(2 * X, 2 * Z, 48, 36); fg.rotateX(-Math.PI / 2); { const p = fg.attributes.position, u = fg.attributes.uv, u1 = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u.setXY(i, p.getX(i), p.getZ(i)); u1[i * 2] = (p.getX(i) + X) / (2 * X); u1[i * 2 + 1] = (p.getZ(i) + Z) / (2 * Z); } fg.setAttribute('uv1', new THREE.BufferAttribute(u1, 2)); }
  add('floor', fg, floorMaterial(mask), { cast: false });
  const cm = photo('ceiling', 'concrete_wall_008', { tile: 3.2, tint: '#b9b4a8', macro: .75, nor: 1.2, sat: .6 }), cg = MAP.slabs ? MAP.slabs.map(q => wbox(q.x0, H, q.z0, q.x1, H + .2, q.z1)) : [wbox(-X, H, -Z, X, H + .2, Z)];
  if (MAP.beamsZ) for (const b of MAP.beamsZ) cg.push(wbox(b.x0, H - MAP.beam.drop, b.z - MAP.beam.w / 2, b.x1, H, b.z + MAP.beam.w / 2)); else { for (const z of [-12.6, -5.2, 5.2, 12.6]) cg.push(wbox(-X, H - MAP.beam.drop, z - MAP.beam.w / 2, X, H, z + MAP.beam.w / 2)); for (const x of [-16, 0, 16]) for (const [a, b] of [[-Z, -12.85], [-12.35, -5.45], [-4.95, 4.95], [5.45, 12.35], [12.85, Z]]) cg.push(wbox(x - .2, H - .28, a, x + .2, H, b)); }
  add('ceiling', mergeGeometries(cg), cm);
  const wm = photo('wall', LK.wall || 'concrete_wall_006', { tile: LK.wallTile || 2.9, tint: LK.wallTint || '#d8d2c6', streak: LK.wall ? .55 : .9, macro: LK.wall ? .12 : .45, nor: 1.1, sat: .75, extra: LK.stripe ? stripe(LK.stripe) : undefined }), t = .3, wg = MAP.custom ? [] : [wbox(-X - t, 0, -Z - t, X + t, H, -Z), wbox(-X - t, 0, Z, X + t, H, Z + t), wbox(-X - t, 0, -Z, -X, H, Z), wbox(X, 0, -Z, X + t, H, E.z - E.w / 2), wbox(X, 0, E.z + E.w / 2, X + t, H, Z), wbox(X, E.h, E.z - E.w / 2, X + t, H, E.z + E.w / 2)];
  for (const w of MAP.walls) { wg.push(wbox(w.x0, 0, w.z0, w.x1, H, w.z1)); solids.push({ ...w, h: H }); } for (const w of MAP.lintels) wg.push(wbox(w.x0, w.y0, w.z0, w.x1, H, w.z1));
  if (!MAP.custom) solids.push({ x0: -X - 1, z0: -Z - 1, x1: X + 1, z1: -Z, h: H }, { x0: -X - 1, z0: Z, x1: X + 1, z1: Z + 1, h: H }, { x0: -X - 1, z0: -Z, x1: -X, z1: Z, h: H }, { x0: X, z0: -Z, x1: X + .3, z1: E.z - E.w / 2, h: H }, { x0: X, z0: E.z + E.w / 2, x1: X + .3, z1: Z, h: H });
  add('walls', mergeGeometries(wg), wm);
  add('columns', mergeGeometries(MAP.columns.map(c => (solids.push({ x0: c.x - MAP.colSize / 2, z0: c.z - MAP.colSize / 2, x1: c.x + MAP.colSize / 2, z1: c.z + MAP.colSize / 2, h: H }), column(c.x, c.z, MAP.colSize, H - .3)))), photo('column', LK.wall || 'concrete_layers_02', { extra: LK.stripe ? stripe(LK.stripe) : undefined, tile: 2.2, tint: '#cfc9bd', streak: .7, macro: .5, sat: .7 }));
  { // paint on posts: a worn band and the bay tag, on all four faces
    const band = decalTex((x, w, h) => { x.fillStyle = '#b9a03a'; x.fillRect(0, 0, w, h); x.fillStyle = '#15140f'; for (let i = -4; i < 10; i++) { x.beginPath(); x.moveTo(i * 64, h); x.lineTo(i * 64 + 32, h); x.lineTo(i * 64 + 32 + h * .5, 0); x.lineTo(i * 64 + h * .5, 0); x.fill(); } }, 256, 256), bm = new THREE.MeshStandardMaterial({ map: band, transparent: true, roughness: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'band' }), gs = [], s = MAP.colSize / 2 + .003, w = MAP.colSize - .08;
    const face = (c, k, y, hh, u) => { const g = new THREE.PlaneGeometry(w, hh); g.translate(0, 0, s); g.rotateY(k * Math.PI / 2); g.translate(c.x, y, c.z); return g; };
    for (const c of MAP.columns) for (let k = 0; k < 4; k++) gs.push(face(c, k, .62, .75)); const q = add('bands', mergeGeometries(gs), bm, { cast: false }); q.renderOrder = 1;
    const cols = { A: '#7d2f27', B: '#31566b', C: '#8a7a2c', D: '#3f6147', E: '#6a4b72' }, N = Math.ceil(Math.sqrt(MAP.columns.length)), cs = N > 6 ? 128 : 256, tx = decalTex((x, W) => MAP.columns.forEach((c, i) => { const u = i % N * cs, v = (i / N | 0) * cs; x.fillStyle = LK.tag || cols[c.tag[0]]; x.fillRect(u, v, cs, cs); x.fillStyle = LK.tagText || '#ddd8c8'; x.font = `700 ${cs * (c.tag.length > 2 ? .6 : .78)}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.tag, u + cs / 2, v + cs * .55); }), N * cs, N * cs), tg = []; MAP.columns.forEach((c, i) => { for (let k = 0; k < 4; k++) { const g = face(c, k, Math.min(1.86, H - .8), .5), q = g.attributes.uv; for (let n = 0; n < q.count; n++) q.setXY(n, (i % N + q.getX(n)) / N, 1 - ((i / N | 0) + 1 - q.getY(n)) / N); tg.push(g); } }); const me = add('tags', mergeGeometries(tg), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'tags' }), { cast: false }); me.renderOrder = 1;
  }
  { // wheel stops
    const g = []; for (const b of MAP.bays) { const w = (b.x1 - b.x0) / b.n; for (let i = 0; i < b.n; i++) { const cx = b.x0 + w * (i + .5), z = b.open > 0 ? b.z0 + .55 : b.z1 - .55; if (!MAP.custom && (Math.abs(cx - 16) < 1 || (b.z0 === 0 || b.z1 === 0))) continue; if (MAP.columns.some(q => Math.abs(q.x - cx) < 1.1 && Math.abs(q.z - z) < .45)) continue; g.push(wbox(cx - .85, 0, z - .07, cx + .85, .11, z + .07)); } } add('stops', mergeGeometries(g), MATS.column);
  }
  { // the way out: a ramp up into weather
    const g = new THREE.PlaneGeometry(E.ramp, E.w + .6, 12, 2); g.rotateX(-Math.PI / 2); g.translate(ex(.3 + E.ramp / 2), 0, E.z); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.smoothstep((es * (p.getX(i) - EX) - 1) / (E.ramp - 1), 0, 1); p.setY(i, k * E.rise); u.setXY(i, p.getX(i), p.getZ(i)); } g.computeVertexNormals(); const f = wbox(EX, -.01, E.z - E.w / 2, ex(.35), 0.001, E.z + E.w / 2); add('ramp', mergeGeometries([g.toNonIndexed(), f].map(q => { q.deleteAttribute('uv1'); return q; })), photo('rampm', 'concrete_floor_damaged_01', { tile: 3 }), { cast: false });
  }
  // ---- adapted models
  const M = {
    lift: skin('lift', 'metal_plate', { tile: 1.4, sat: .5, rough: [.28, .7], metal: .55, wear: .3 }), vending: skin('vending', 'green_metal_rust', { tile: 1.1, sat: .75, rough: [.25, .7], wear: .3 }), exting: skin('exting', 'green_metal_rust', { tile: .5, sat: .85, dark: .7, rough: [.25, .7], wear: .5 }),
    firedoor: skin('firedoor', 'blue_metal_plate', { tile: 1.3, sat: .45, dark: .6, rough: [.4, .85], metal: .3, wear: .6 }), exitsign: skin('exitsign', 'metal_plate', { tile: 1, sat: 1, wear: 0, grime: .2 }), ticket: skin('ticket', 'green_metal_rust', { tile: .9, sat: .7, wear: .5, metal: .2 }),
    bin: skin('bin', 'green_metal_rust', { tile: 1, sat: .55, dark: .6, rough: [.45, .9], wear: .35 }), cart: skin('cart', 'metal_plate', { tile: .6, sat: .4, metal: .6, wear: .7 }), pipe: skin('pipe', 'rusty_metal_04', { tile: .9, sat: .3, dark: .55, metal: .55, wear: .8, rough: [.35, .9] }), cam: skin('cam', 'metal_plate', { tile: .5, sat: .4 }),
    meter: skin('meter', 'green_metal_rust', { tile: .7, sat: .4, dark: .75, metal: .4, wear: .6 }), shutter: skin('shutter', 'painted_metal_shutter', { tile: 1.2, sat: .4, dark: .62, metal: .6, wear: .75, rough: [.3, .8] }), fence: skin('fence', 'rusty_metal_04', { tile: .5, sat: .2, dark: .5, metal: .75, wear: .8, rough: [.3, .75] }), strip: skin('strip', 'metal_plate', { tile: 1, sat: .3, dark: .55, metal: .3, wear: .5 }), toolbox: skin('toolbox', 'green_metal_rust', { tile: .5, sat: .8, wear: .5, metal: .3 }),
  };
  const put = async (n, mat, x, y, z, r = 0, k = 1) => { const o = await model(MODELS[n] || n); smooth(o); o.traverse(m => { if (m.isMesh) { if (mat) m.material = mat; m.castShadow = m.receiveShadow = true; } }); const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = r; g.scale.setScalar(k); root.add(g); g.name = n; return g; };
  const props = {}, exitSigns = [], batch = [];
  for (const p of MAP.props) {
    const o = await put(p.m, p.m === 'cone' ? null : M[MODELS[p.m]], p.x, p.y || 0, p.z, p.r || 0, p.k || 1); (props[p.m] ||= []).push(o);
    if (p.tip) { o.rotation.set(Math.PI / 2 * .94, 0, p.r); o.position.y = .2; } if (p.m === 'cam') o.position.y = H - (2.9 + 1.1) * (p.k || 1); if (p.m === 'exitsign') { o.position.y = Math.min(2.36, H - .33) - 2.2 * (p.k || 1) + (p.y || 0) + .02; exitSigns.push(o); }
    if (p.solid) { const [a, b, h] = p.solid; solids.push({ x0: p.x - a, z0: p.z - b, x1: p.x + a, z1: p.z + b, h }); }
  }
  for (const f of MAP.fences) { const dx = f.x1 - f.x0, dz = f.z1 - f.z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 3)); for (let i = 0; i < n; i++) { const k = (i + .5) / n, o = await put('fence', M.fence, f.x0 + dx * k, 0, f.z0 + dz * k, dz ? Math.PI / 2 : 0); o.scale.set(L / n / 4, 1.38, 1); batch.push(o); } { const ex = dz ? .06 : 0, ez = dx ? .06 : 0; solids.push({ x0: Math.min(f.x0, f.x1) - ex, z0: Math.min(f.z0, f.z1) - ez, x1: Math.max(f.x0, f.x1) + ex, z1: Math.max(f.z0, f.z1) + ez, h: 2.4, see: 1 }); } }
  const kennel = {}; if (MAP.kennel) { const k = MAP.kennel; for (const [n, x0, z0, x1, z1] of [['divider', k.xm, k.z0, k.xm, k.z1], ['gateL', k.x0, k.z1, k.xm, k.z1], ['gateR', k.xm, k.z1, k.x1, k.z1]]) { const dz = z1 - z0, dx = x1 - x0, L = Math.hypot(dx, dz), o = await put('fence', M.fence, 0, 0, 0, 0), g = new THREE.Group(); o.scale.set(L / 4, 1.38, 1); o.position.set(L / 2, 0, 0); g.add(o); g.position.set(x0, 0, z0); g.rotation.set(0, dz ? -Math.PI / 2 : 0, 0); root.add(g); const e = .06, s = { x0: x0 - (dz ? e : 0), x1: x1 + (dz ? e : 0), z0: z0 - (dx ? e : 0), z1: z1 + (dx ? e : 0), h: 2.4, see: 1, kennel: n }; solids.push(s); kennel[n] = { root: g, panel: o, L, solid: s, x0, z0, x1, z1 }; } }
  for (const p of MAP.pipes) for (let x = p.x0 + 2; x < p.x1; x += 4) { const o = await put('pipestack', M.pipe, x, H - .02, p.z); o.scale.set(1, .55, .5); o.rotation.x = Math.PI; batch.push(o); }
  // roller shutter, curtain lifts
  const sh = await put('shutter', M.shutter, ex(.02), 0, E.z, -es * Math.PI / 2, 1); let curtain = null; sh.traverse(o => { if (o.name === 'curtain') curtain = o; }); const cy0 = curtain ? curtain.position.y : 0, cs = solidX(ex(-.15), E.z - 1.8, ex(.3), E.z + 1.8, H, { gate: 1 }); solids.push(cs, solidX(ex(-.3), E.z - 2, EX, E.z - 1.62, H), solidX(ex(-.3), E.z + 1.62, EX, E.z + 2, H));
  const shutter = { root: sh, curtain, k: 0, set(k) { this.k = k; if (curtain) { curtain.position.y = cy0 + k * 1.78; curtain.scale.y = 1 - k * .82; curtain.position.y = cy0 + k * 1.68; } cs.off = k > .8; } };
  // strip lights
  const fixtures = [], tubeG = new THREE.CylinderGeometry(.019, .019, 1.86, 8); tubeG.rotateZ(Math.PI / 2);
  let id = 0; for (const l of MAP.lights) { const o = await put('strip', M.strip, l.x, 0, l.z, l.r ? Math.PI / 2 : 0); const dp = MAP.drop ?? .62; o.position.y = H - 3.0 + .02 + .62 - dp; const y = H - dp; const tubes = [-.055, .055].map(dz => { const m = new THREE.Mesh(tubeG, new THREE.MeshStandardMaterial({ color: '#c9ccc4', emissive: '#ffffff', emissiveIntensity: 0, roughness: .35 })); m.position.set(0, 0, dz); return m; }), tg = new THREE.Group(); tg.add(...tubes); tg.position.set(l.x, y, l.z); tg.rotation.y = l.r ? Math.PI / 2 : 0; if (l.s === 'dead' && id % 3 === 0) { tg.rotation.z = .16; o.rotation.z = 0; } root.add(tg); fixtures.push({ id: id++, pos: new V(l.x, y, l.z), rot: tg.rotation.y, len: 1.9, zone: l.zone, state: l.s, tubes, tube: tubes[0], group: tg, housing: o }); }
  // cars
  const cars = []; for (const c of MAP.cars) { const o = await model('car_' + c.kind); const g = new THREE.Group(); g.add(o); const lamps = { head: [], tail: [], signal: [] }; paintCar(o, c, lamps); g.position.set(c.x, 0, c.z); g.rotation.y = c.yaw; root.add(g); if (c.flat) o.rotation.z = .012; const b = new THREE.Box3().setFromObject(g), i = .06; for (const k in lamps) lamps[k].length = 0; for (const m of fold(g)) { const k = { car_headlight: 'head', car_taillight: 'tail', car_signal: 'signal' }[m.name]; if (k) lamps[k].push(m); } solids.push({ x0: b.min.x + i, z0: b.min.z + i, x1: b.max.x - i, z1: b.max.z - i, h: 1.4, car: c.id }); cars.push({ id: c.id, root: g, pos: new V(c.x, 0, c.z), yaw: c.yaw, lamps, mine: !!c.mine, size: b.getSize(new V()) }); }
  { const h = new THREE.Group(), all = new THREE.Group(); all.name = 'static'; root.add(all); for (const o of batch) h.add(o); fold(h, all); }
  const stairs = await makeStairs({ root, add, solids, wbox, wuv, smooth, ex, es, H, wm });
  const tb = await put('toolbox', M.toolbox, MAP.spots.fuse.x, .0, MAP.spots.fuse.z - .35, .4, 1.15);
  return { root, meshes, stairs, mask, fixtures, cars, shutter, elevator: props.lift[0], breaker: props.meter[0], exitSigns, solids, props, kennel, toolbox: tb, update(dt, s) {} };
}
// real paint: dusty clear-coat over the model's own panels, photo grime on top
function paintCar(o, c, lamps) {
  const dust = MATS.floorB || photo('floorB', 'concrete_floor_damaged_01');
  o.traverse(m => {
    if (!m.isMesh) return; if (/mirrors_and_aero/.test(m.name) || /mirrors_and_aero/.test(m.parent?.name || '')) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) if ((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 > -.5) keep.push(i, i + 1, i + 2); g.setIndex(keep); m.geometry = g.toNonIndexed(); } m.castShadow = m.receiveShadow = true; const n = m.material.name || ''; const big = c.kind === 'van'; let q;
    if (big) { smooth(m, .6); const base = m.name.includes('glass') ? 'glass' : m.name.includes('trim') || m.name.includes('rim') ? 'chrome' : m.name.includes('tyre') ? 'tyre' : 'paint'; q = make(base); if (base === 'paint') q.vertexColors = false; if (m.parent && /tyre/.test(m.name)) q = make('tyre'); }
    else q = make(n);
    m.material = q; if (n === 'headlight') lamps.head.push(m); if (n === 'taillight') lamps.tail.push(m); if (n === 'signal') lamps.signal.push(m);
  });
  function make(n) {
    const k = c.id + n; if (paintCar.c[k]) return paintCar.c[k]; const S = p => new THREE.MeshPhysicalMaterial({ name: 'car_' + n, ...p }); let q;
    if (n === 'paint') q = S({ color: c.color, metalness: .45, roughness: .38, clearcoat: 1, clearcoatRoughness: .12 }); else if (n === 'glass') q = S({ color: '#0b0f11', metalness: 0, roughness: .06, transparent: true, opacity: .72, clearcoat: 1 }); else if (n === 'chrome' || n === 'rim') q = S({ color: '#8d8f8e', metalness: .95, roughness: .3 }); else if (n === 'tyre') q = S({ color: '#141414', roughness: .92 }); else if (n === 'headlight') q = S({ color: '#aab0b2', roughness: .12, metalness: .3, emissive: '#fff2d8', emissiveIntensity: 0, clearcoat: 1 }); else if (n === 'taillight') q = S({ color: '#4a0808', roughness: .15, emissive: '#ff1a0c', emissiveIntensity: 0, clearcoat: 1 }); else if (n === 'signal') q = S({ color: '#6a3a08', roughness: .2, emissive: '#ff7a10', emissiveIntensity: 0, clearcoat: 1 }); else q = S({ color: '#111213', roughness: .75 });
    if (/paint|glass|trim|chrome|rim/.test(n)) dustify(q, dust.map, n === 'glass' ? c.dust * .7 : c.dust); return paintCar.c[k] = q;
  }
}
paintCar.c = {};
function dustify(m, map, d) {
  m.onBeforeCompile = s => { s.uniforms.tDu = { value: map }; s.uniforms.uDu = { value: d }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq=modelMatrix*vec4(position,1.);vOP=wq.xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vWN;uniform sampler2D tDu;uniform float uDu;float gDu;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 aw=abs(vWN);vec2 du=aw.y>.6?vOP.xz:aw.x>aw.z?vOP.zy:vOP.xy;float dn=dot(texture2D(tDu,du*.7).rgb,vec3(1.1)),d2=dot(texture2D(tDu,du*2.9+.3).rgb,vec3(1.1));gDu=uDu*clamp(smoothstep(-.1,.9,vWN.y)*.85+smoothstep(.75,.15,vOP.y)*.8+.12,0.,1.)*clamp(.45+dn*.8-d2*.35,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.215,.19)*(.6+dn*.6),gDu);diffuseColor.a=mix(diffuseColor.a,1.,gDu*.8);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,gDu);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gDu;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-gDu;\n#endif'); };
}
