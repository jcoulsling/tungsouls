// Pest Control: the rules, with nothing drawn. House = robot appliances, Pests = everything that wants the cake.
export const LANES = 5, COLS = 9, WAVES = 3, PLUGS = 3;
export const HOUSE = {
  lamp: { name: 'Lamp', cost: 2, hp: 6, every: 7, say: 'Makes power. Tap its sparks' },
  toaster: { name: 'Toaster', cost: 3, hp: 7, every: 1.25, dmg: 1, say: 'Fires toast down its lane' },
  fridge: { name: 'Fridge', cost: 2, hp: 34, say: 'A big cold wall. Slows whoever bites it' },
  microwave: { name: 'Microwave', cost: 3, hp: 12, dmg: 20, say: 'One big blast when a pest comes close' },
  phone: { name: 'Phone', cost: 2, hp: 6, every: 6, say: 'Rings and stuns pests near it' },
};
export const PESTS = {
  ants: { name: 'Ants', cost: 2, n: 5, hp: 1, v: .42, bite: .5, say: 'Five in a line' },
  beetle: { name: 'Beetle', cost: 3, hp: 6, v: .62, bite: 1.2, shell: 1, say: 'Quick. Its shell takes one deadly hit' },
  wasp: { name: 'Wasp', cost: 4, hp: 7, v: .52, bite: 1.5, fly: 1, say: 'Flies right over fridges' },
  rat: { name: 'Rat', cost: 6, hp: 20, v: .3, bite: 2.8, say: 'Tough. Chews cords and cuts the power' },
  raccoon: { name: 'Raccoon', cost: 11, hp: 52, v: .24, bite: 0, throws: 2.6, boss: 1, say: 'Throws appliances away. Last wave, one only' },
};
export const HK = Object.keys(HOUSE), PK = Object.keys(PESTS), POWER = [13, 8, 8], POINTS = [8, 13, 19], DROP = 45;
export class Game {
  constructor(seed = 1) { this.seed = seed; this.wave = 0; this.power = POWER[0]; this.units = []; this.pests = []; this.shots = []; this.sparks = []; this.squad = {}; this.off = [0, 0, 0, 0, 0]; this.load = [0, 0, 0, 0, 0]; this.vac = [1, 1, 1, 1, 1].map((v, l) => ({ l, x: -.55, go: 0, used: false })); this.phase = 'house'; this.ev = []; this.id = 1; this.t = 0; this.stats = { toast: 0, sparks: 0, wrecked: 0, pests: 0 }; }
  rnd() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  at(l, c) { return this.units.find(u => u.l === l && u.c === c); }
  count(l) { return this.units.filter(u => u.l === l).length; }
  // ---- the House's turn
  place(k, l, c) { const h = HOUSE[k]; if (this.phase !== 'house' || this.power < h.cost || this.at(l, c) || l < 0 || c < 0 || l >= LANES || c >= COLS) return false; this.power -= h.cost; const u = { id: this.id++, k, l, c, hp: h.hp, max: h.hp, t: (h.every || 0) * (.35 + .5 * this.rnd()), fresh: true }; this.units.push(u); this.ev.push(['place', u]); return u; }
  lift(u) { if (this.phase !== 'house' || !u.fresh) return false; this.units.splice(this.units.indexOf(u), 1); this.power += HOUSE[u.k].cost; this.ev.push(['lift', u]); return true; }
  houseDone() { for (const u of this.units) u.fresh = false; this.points = POINTS[this.wave]; this.squad = Object.fromEntries(PK.map(k => [k, 0])); this.phase = 'pests'; }
  // ---- the Pests' turn
  can(k) { const p = PESTS[k]; return this.points >= p.cost && !(p.boss && (this.wave < WAVES - 1 || this.squad[k])); }
  buy(k) { if (this.phase !== 'pests' || !this.can(k)) return false; this.squad[k]++; this.points -= PESTS[k].cost; return true; }
  sell(k) { if (this.phase !== 'pests' || !this.squad[k]) return false; this.squad[k]--; this.points += PESTS[k].cost; return true; }
  left() { return PK.reduce((n, k) => n + (this.squad[k] || 0), 0); }
  pestsDone() { if (!this.left()) return false; this.phase = 'fight'; this.t = 0; this.wait = 0; this.load.fill(0); this.off.fill(0); return true; }
  drop(k, l) { if (this.phase !== 'fight' || !this.squad[k] || this.wait > 0) return false; const p = PESTS[k]; this.squad[k]--; this.wait = .7; for (let i = 0; i < (p.n || 1); i++) this.pests.push({ id: this.id++, k, l, x: COLS + .35 + i * .42, hp: p.hp, max: p.hp, stun: 0, slow: 0, shell: p.shell || 0, t: 1, dz: p.n ? (i % 2 ? .13 : -.13) : 0 }); this.ev.push(['drop', k, l]); return true; }
  take(s) { const i = this.sparks.indexOf(s); if (i < 0) return false; this.sparks.splice(i, 1); this.power++; this.stats.sparks++; this.ev.push(['spark', s]); return true; }
  hurt(p, d, how) { p.hp -= d; p.hit = .12; if (p.hp <= 0 && p.shell) { p.shell = 0; p.hp = 1; this.ev.push(['shell', p]); return; } if (p.hp <= 0 && !p.dead) { p.dead = true; this.stats.pests++; this.ev.push(['dead', p, how]); } }
  trip(l, t, why) { if (this.off[l] < t) this.off[l] = t; this.ev.push(['trip', l, why]); }
  wreck(u, by) { const i = this.units.indexOf(u); if (i < 0) return; this.units.splice(i, 1); this.stats.wrecked++; this.ev.push([by === 'raccoon' ? 'throw' : 'wreck', u, by]); if (by === 'rat') this.trip(u.l, 5, 'rat'); }
  step(dt) {
    if (this.phase !== 'fight') return; this.t += dt; this.wait = Math.max(0, this.wait - dt); if (this.t > DROP && this.left() && !this.wait) this.drop(PK.find(k => this.squad[k]), Math.floor(this.rnd() * LANES));
    for (let l = 0; l < LANES; l++) if (this.off[l] > 0) { this.off[l] -= dt; if (this.off[l] <= 0) { this.off[l] = 0; this.ev.push(['on', l]); } }
    for (const u of [...this.units]) { const h = HOUSE[u.k]; u.hit = Math.max(0, (u.hit || 0) - dt); if (this.off[u.l] > 0) continue; const X = u.c + .5;
      if (u.k === 'lamp') { u.t -= dt; if (u.t <= 0) { u.t = h.every; const s = { id: this.id++, x: X, l: u.l, life: 7 }; this.sparks.push(s); this.ev.push(['glow', u, s]); } }
      else if (u.k === 'toaster') { u.t = Math.max(0, u.t - dt); if (!u.t && this.pests.some(p => p.l === u.l && !p.dead && p.x > X && p.x < COLS + .3)) { u.t = h.every; this.shots.push({ id: this.id++, l: u.l, x: X + .3, d: h.dmg }); this.stats.toast++; this.ev.push(['toast', u]); } }
      else if (u.k === 'phone') { u.t = Math.max(0, u.t - dt); if (!u.t) { const L = this.pests.filter(p => !p.dead && Math.abs(p.l - u.l) < 2 && Math.abs(p.x - X) < 2.4); if (L.length) { u.t = h.every; for (const p of L) p.stun = 1.7; this.ev.push(['ring', u]); } } }
      else if (u.k === 'microwave') { if (!u.arm && this.pests.some(p => p.l === u.l && !p.dead && Math.abs(p.x - X) < 1.05)) { u.arm = 1.15; this.ev.push(['arm', u]); } if (u.arm) { u.arm -= dt; if (u.arm <= 0) { this.units.splice(this.units.indexOf(u), 1); this.ev.push(['boom', u]); for (const p of this.pests) if (!p.dead && Math.abs(p.l - u.l) < 2 && Math.abs(p.x - X) < 1.65) this.hurt(p, h.dmg, 'boom'); } } } }
    for (const s of this.shots) { s.x += 5.2 * dt; let b = null; for (const p of this.pests) if (!p.dead && p.l === s.l && p.x <= s.x + .12 && p.x > s.x - .5 && (!b || p.x < b.x)) b = p; if (b) { s.gone = true; this.ev.push(['hit', b, s]); this.hurt(b, s.d); } else if (s.x > COLS + .8) s.gone = true; } this.shots = this.shots.filter(s => !s.gone);
    for (const p of this.pests) { if (p.dead) continue; const q = PESTS[p.k]; p.hit = Math.max(0, (p.hit || 0) - dt); p.slow = Math.max(0, p.slow - dt); if (p.stun > 0) { p.stun -= dt; continue; } const k = p.slow ? .55 : 1; let b = null; for (const u of this.units) { if (u.l !== p.l || (q.fly && u.k === 'fridge')) continue; const d = p.x - (u.c + .5); if (d < .72 && d > -.2 && (!b || u.c > b.c)) b = u; } p.bite = b ? b.id : 0; p.over = q.fly && this.units.some(u => u.l === p.l && u.k === 'fridge' && Math.abs(p.x - u.c - .5) < .95);
      if (b) { if (b.k === 'fridge') p.slow = 1; if (q.throws) { p.t -= dt / q.throws * k; if (p.t <= 0) { p.t = 1; this.wreck(b, 'raccoon'); } } else { const d = q.bite * k * dt; b.hp -= d; b.hit = .1; if (this.count(p.l) > PLUGS && !this.off[p.l]) { this.load[p.l] += d; if (this.load[p.l] > 9) { this.load[p.l] = 0; this.trip(p.l, 4, 'over'); } } if (b.hp <= 0) this.wreck(b, p.k); } }
      else { p.x -= q.v * k * dt; if (p.x < -.1 && !this.vac[p.l].used) { const v = this.vac[p.l]; v.used = true; v.go = 1; this.ev.push(['vac', v]); } if (p.x < -.75) { this.phase = 'over'; this.winner = 'pests'; this.ev.push(['cake', p]); return; } } }
    for (const v of this.vac) if (v.go) { v.x += 7 * dt; for (const p of this.pests) if (!p.dead && p.l === v.l && p.x < v.x + .5 && p.x > v.x - .9) { p.shell = 0; if (p.k === 'raccoon' && p.hp > 26) { p.hp -= 26; p.x += 1.4; p.stun = 2; v.go = 0; v.x = 99; } else this.hurt(p, 99, 'vac'); } if (v.x > COLS + 1) { v.go = 0; v.x = 99; } }
    this.pests = this.pests.filter(p => !p.dead); for (const s of this.sparks) s.life -= dt; this.sparks = this.sparks.filter(s => s.life > 0);
    if (!this.pests.length && !this.left() && !this.vac.some(v => v.go)) { this.shots = []; this.off.fill(0); this.wave++; if (this.wave >= WAVES) { this.phase = 'over'; this.winner = 'house'; this.ev.push(['safe']); } else { for (const s of [...this.sparks]) this.take(s); this.power += POWER[this.wave]; for (const u of this.units) { u.hp = u.max; u.arm = 0; } this.phase = 'house'; this.ev.push(['clear']); } }
  }
}
// ---- the computer, on either side
export function botHouse(g) {
  const n = k => g.units.filter(u => u.k === k).length, free = (l, a, b, s = 1) => { for (let c = a; s > 0 ? c <= b : c >= b; c += s) if (!g.at(l, c)) return c; return -1; }, put = (k, l, a, b, s) => { const c = free(l, a, b, s); return c >= 0 && g.place(k, l, c); }, order = [...Array(LANES).keys()].sort(() => g.rnd() - .5), guns = l => g.units.filter(u => u.l === l && u.k === 'toaster').length; let i = 0;
  if (g.wave < 2) for (const l of order) { if (n('lamp') >= 2 + g.wave) break; if (!g.at(l, 0)) g.place('lamp', l, 0); }
  while (g.power >= 2 && i++ < 60) { const bare = order.filter(l => !g.units.some(u => u.l === l && u.k !== 'lamp')); if (bare.length && g.power >= 3) { put(g.wave || g.rnd() < .65 ? 'toaster' : 'microwave', bare[0], g.at(bare[0], 0) ? 1 : 1, 3); continue; } const l = [...order].sort((a, b) => g.count(a) + guns(a) - g.count(b) - guns(b) + (g.rnd() - .5))[0]; if (g.count(l) >= PLUGS + (g.wave > 1 ? 1 : 0)) { const m = order.find(q => g.count(q) < PLUGS + 1); if (m === undefined) break; } const r = g.rnd(); if (r < .5) put('toaster', l, 1, 3); else if (r < .72) put('fridge', l, 5, 4, -1); else if (r < .88) put('microwave', l, 4, 6); else put('phone', l, 3, 4); }
}
export function botSquad(g) { let i = 0; while (i++ < 60) { const o = PK.filter(k => g.can(k)); if (!o.length) break; if (g.wave === 2 && g.can('raccoon') && !g.squad.raccoon && g.rnd() < .6) { g.buy('raccoon'); continue; } g.buy(o[Math.floor(g.rnd() * o.length)]); } }
export function botDrop(g, m, dt) { m.t = (m.t === undefined ? 1 : m.t) - dt; if (m.t > 0 || !g.left()) return; m.t = 1.2 + g.rnd() * 3; const lane = l => g.units.reduce((s, u) => s + (u.l === l ? { toaster: 4, microwave: 5, fridge: 2, phone: 2, lamp: 0 }[u.k] : 0), 0) + g.rnd() * 5 - (g.pests.some(p => p.l === l) ? 2 : 0) - (g.off[l] > 0 ? 6 : 0), l = [...Array(LANES).keys()].sort((a, b) => lane(a) - lane(b))[0], K = PK.filter(k => g.squad[k]), k = K[Math.floor(g.rnd() * K.length)]; g.drop(k, l); }
