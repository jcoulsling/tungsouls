// Pest Control: the rules, with nothing drawn. House = robot appliances, Pests = everything that wants to get in.
// Both sides place at the same time, each on its own part of the yard, and see the other side's new pieces only when the wave starts.
export const LANES = 5, COLS = 9, HALF = 6, WAVES = 5, PLUGS = 3;
export const HOUSE = {
  lamp: { name: 'Lamp', cost: 2, hp: 7, every: 7, say: 'Makes power. Tap its sparks' },
  toaster: { name: 'Toaster', cost: 3, hp: 9, every: 1.45, dmg: .7, shot: 'toast', say: 'Fires toast down its lane' },
  fridge: { name: 'Fridge', cost: 2, hp: 36, wall: 1, say: 'A big cold wall. Slows whoever bites it' },
  // the rest are picked between waves
  stapler: { name: 'Stapler', cost: 4, hp: 9, every: 1.4, dmg: 1, shot: 'staple', say: 'Two staples at a time, down its lane' },
  aircon: { name: 'Air con', cost: 3, hp: 10, every: 1.5, dmg: .8, shot: 'cold', say: 'Cold blasts that hurt and slow' },
  phone: { name: 'Phone', cost: 2, hp: 8, every: 6, say: 'Rings and stuns every pest near it' },
  microwave: { name: 'Microwave', cost: 3, hp: 13, dmg: 22, say: 'One big blast when a pest comes close' },
  iron: { name: 'Iron', cost: 2, hp: 9, dmg: 1.1, flat: 1, say: 'Burns pests that walk over it. Cannot be bitten' },
  blender: { name: 'Blender', cost: 3, hp: 14, every: 6, dmg: 24, say: 'Grinds up one pest next to it, then rests' },
  tv: { name: 'TV', cost: 2, hp: 24, say: 'Pests in the next lanes come over to watch' },
  coffee: { name: 'Coffee', cost: 3, hp: 9, say: 'Everything around it works much faster' },
  grill: { name: 'Grill', cost: 4, hp: 14, dmg: .9, say: 'Flames hit every pest up to 2 tiles ahead' },
  boombox: { name: 'Boombox', cost: 3, hp: 10, every: 5, say: 'Blasts pests backward in three lanes' },
  ice: { name: 'Ice maker', cost: 3, hp: 13, say: 'Freezes the whole yard once' },
  speaker: { name: 'Speaker', cost: 5, hp: 10, every: 1.7, dmg: .9, shot: 'sound', late: 1, say: 'Fires down three lanes at once' },
  printer: { name: 'Printer', cost: 4, hp: 9, every: 1.3, dmg: .9, late: 1, say: 'Paper planes chase any pest, flyers first' },
  vending: { name: 'Vending', cost: 5, hp: 13, every: 2.8, dmg: 3, late: 1, say: 'Lobs cans that splash everyone nearby' },
  stove: { name: 'Stove', cost: 4, hp: 75, wall: 1, tall: 1, late: 1, say: 'Huge wall. Burns biters, stops flyers and hoppers' },
};
export const PESTS = {
  ants: { name: 'Ants', cost: 2, n: 5, hp: .7, v: .42, bite: .45, say: 'Five in a line' },
  beetle: { name: 'Beetle', cost: 3, hp: 4, v: .55, bite: 1.2, shell: 1, say: 'Its shell takes one deadly hit' },
  caterpillar: { name: 'Caterpillar', cost: 2, hp: 7, v: .32, bite: 1.6, say: 'Slow and hungry' },
  // the rest are picked between waves
  aphid: { name: 'Aphid', cost: 1, hp: 3, v: .4, bite: .7, say: 'Weak, but cheap' },
  wasp: { name: 'Wasp', cost: 3, hp: 7, v: .5, bite: 1.5, fly: 1, say: 'Flies right over fridges' },
  hopper: { name: 'Hopper', cost: 3, hp: 9, v: .6, bite: 1.3, say: 'Jumps over the first appliance it meets' },
  woodlouse: { name: 'Woodlouse', cost: 4, hp: 13, v: .4, bite: 1.2, say: 'Shots bounce off until it stops to bite' },
  centipede: { name: 'Centipede', cost: 3, hp: 6, v: 1.0, bite: 1.1, say: 'The fastest thing in the yard' },
  snail: { name: 'Snail', cost: 5, hp: 40, v: .19, bite: 1.5, say: 'Very slow, very tough' },
  rat: { name: 'Rat', cost: 5, hp: 18, v: .3, bite: 2.6, say: 'Chews cords and cuts the lane’s power' },
  worm: { name: 'Worm', cost: 4, hp: 9, v: .8, bite: 1.6, say: 'Tunnels under and attacks from behind' },
  spider: { name: 'Spider', cost: 3, hp: 10, v: .34, bite: 1.2, say: 'Webs the appliance ahead so it stops' },
  ladybird: { name: 'Ladybird', cost: 3, hp: 8, v: .36, bite: .8, say: 'Heals the pests around it' },
  firefly: { name: 'Firefly', cost: 3, hp: 5, v: .28, bite: .8, fly: 1, say: 'Steals House power while it lives' },
  bumblebee: { name: 'Bumblebee', cost: 4, hp: 11, v: .38, bite: 1.2, fly: 1, say: 'Pests around it move and bite faster' },
  butterfly: { name: 'Butterfly', cost: 3, hp: 7, v: .5, bite: .8, fly: 2, late: 1, say: 'Flies over everything but a Stove' },
  pigeon: { name: 'Pigeon', cost: 4, hp: 12, v: 1.3, bite: 1, fly: 2, late: 1, say: 'Carries off one appliance, then leaves' },
  mantis: { name: 'Mantis', cost: 8, hp: 24, v: .34, bite: 0, hits: 13, late: 1, say: 'Cuts most appliances down in one strike' },
  queen: { name: 'Ant queen', cost: 7, hp: 24, v: .2, bite: 1.6, late: 1, say: 'Keeps calling more ants' },
  raccoon: { name: 'Raccoon', cost: 11, hp: 48, v: .24, bite: 0, throws: 2.8, late: 1, boss: 1, say: 'Throws appliances away. One per wave' },
};
export const HK = Object.keys(HOUSE), PK = Object.keys(PESTS), POWER = [11, 8, 8, 9, 10], POINTS = [4, 7, 12, 17, 23], KIT = { h: HK.slice(0, 3), p: PK.slice(0, 3) };
export class Game {
  constructor(seed = 1) {
    this.seed0 = this.seed = seed; this.wave = 0; this.power = POWER[0]; this.points = POINTS[0]; this.units = []; this.nest = []; this.pests = []; this.shots = []; this.sparks = []; this.off = [0, 0, 0, 0, 0]; this.load = [0, 0, 0, 0, 0];
    this.vac = [1, 1, 1, 1, 1].map((v, l) => ({ l, x: -.55, go: 0, used: false })); this.phase = 'set'; this.own = { h: [...KIT.h], p: [...KIT.p] }; this.offer = { h: null, p: null }; this.ok = { h: false, p: false }; this.ev = []; this.id = 1; this.t = 0; this.stats = { shots: 0, sparks: 0, wrecked: 0, pests: 0 }; }
  rnd() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  at(l, c) { return this.units.find(u => u.l === l && u.c === c); }
  nat(l, c) { return this.nest.find(u => u.l === l && u.c === c); }
  count(l) { return this.units.filter(u => u.l === l).length; }
  // ---- between waves: one new kind out of three. Worked out from the seed and the wave, so both phones agree whatever order things happen in
  deal(side) { let s = (this.seed0 * 31 + this.wave * 7919 + (side === 'h' ? 17 : 5003)) % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); const D = side === 'h' ? HOUSE : PESTS, pool = Object.keys(D).filter(k => !this.own[side].includes(k) && !(D[k].late && this.wave < 2)), out = []; while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }
  pick(side, k) { if (this.phase !== 'set' || !this.offer[side] || !this.offer[side].includes(k)) return false; this.own[side].push(k); this.offer[side] = null; return true; }
  free(side) { return this.phase === 'set' && !this.ok[side] && !this.offer[side]; }
  // ---- the House places
  place(k, l, c) { const h = HOUSE[k]; if (!h || !this.free('h') || !this.own.h.includes(k) || this.power < h.cost || !(l >= 0 && c >= 0 && l < LANES && c < HALF) || this.at(l, c)) return false; this.power -= h.cost; const u = { id: this.id++, k, l, c, hp: h.hp, max: h.hp, t: (h.every || 0) * (.35 + .5 * ((this.id * 37 % 101) / 101)), jam: 0, fresh: true }; this.units.push(u); this.ev.push(['place', u]); return u; }
  lift(u) { if (!this.free('h') || !u.fresh) return false; this.units.splice(this.units.indexOf(u), 1); this.power += HOUSE[u.k].cost; this.ev.push(['lift', u]); return true; }
  // ---- the Pests place
  make(k, l, x, i = 0) { const p = PESTS[k]; return { id: this.id++, k, l, x, hp: p.hp, max: p.hp, stun: 0, slow: 0, shell: p.shell || 0, t: 1, dir: -1, dz: p.n ? (i % 2 ? .13 : -.13) : 0 }; }
  put(k, l, c) { const p = PESTS[k]; if (!p || !this.free('p') || !this.own.p.includes(k) || this.points < p.cost || !(l >= 0 && l < LANES && c >= HALF && c < COLS) || this.nat(l, c) || (p.boss && this.nest.some(n => n.k === k))) return false; this.points -= p.cost; const n = { k, l, c, id: this.id++, fresh: true, list: [] }; for (let i = 0; i < (p.n || 1); i++) n.list.push(this.make(k, l, p.n ? c + .12 + i * .19 : c + .5, i)); this.nest.push(n); this.ev.push(['put', n]); return n; }
  unput(n) { if (!this.free('p')) return false; this.nest.splice(this.nest.indexOf(n), 1); this.points += PESTS[n.k].cost; this.ev.push(['unput', n]); return true; }
  canReady(side) { return this.free(side) && (side === 'h' || this.nest.length > 0); }
  ready(side) { if (!this.canReady(side)) return false; this.ok[side] = true; if (this.ok.h && this.ok.p) { for (const u of this.units) u.fresh = false; this.phase = 'fight'; this.t = 0; this.pause = 1.5; this.hungry = false; this.load.fill(0); this.off.fill(0); this.pests = this.nest.flatMap(n => n.list); this.nest = []; this.ev.push(['reveal']); } return true; }
  // ---- the fight
  take(s) { const i = this.sparks.indexOf(s); if (i < 0) return false; this.sparks.splice(i, 1); this.power++; this.stats.sparks++; this.ev.push(['spark', s]); return true; }
  hurt(p, d, how) { if (p.dead) return; if (p.k === 'woodlouse' && how === 'shot' && !p.bite) { d *= .3; this.ev.push(['tink', p]); } p.hp -= d; p.hit = .12; if (p.hp <= 0 && p.shell) { p.shell = 0; p.hp = 1; this.ev.push(['shell', p]); return; } if (p.hp <= 0) { p.dead = true; this.stats.pests++; this.ev.push(['dead', p, how]); } }
  trip(l, t, why) { if (this.off[l] < t) this.off[l] = t; this.ev.push(['trip', l, why]); }
  wreck(u, by) { const i = this.units.indexOf(u); if (i < 0) return; this.units.splice(i, 1); this.stats.wrecked++; this.ev.push([by === 'raccoon' ? 'throw' : by === 'pigeon' ? 'stolen' : 'wreck', u, by]); if (by === 'rat') this.trip(u.l, 5, 'rat'); }
  spend(u, e) { this.units.splice(this.units.indexOf(u), 1); this.ev.push([e, u]); }
  shoot(u, kind, l, d, o) { this.shots.push({ id: this.id++, k: kind, l, x: u.c + .8, d, ...o }); }
  // what a pest can bite: a wasp passes walls, a butterfly or pigeon passes everything, but nothing flies over a Stove
  food(p, u) { const h = HOUSE[u.k], f = PESTS[p.k].fly || 0; return !h.flat && !(f && h.wall && !h.tall) && !(f > 1 && !h.tall); }
  step(dt) {
    if (this.phase !== 'fight') return; if (this.pause > 0) { this.pause -= dt; return; } this.t += dt;
    for (let l = 0; l < LANES; l++) if (this.off[l] > 0) { this.off[l] -= dt; if (this.off[l] <= 0) { this.off[l] = 0; this.ev.push(['on', l]); } }
    const live = this.pests.filter(p => !p.dead && !p.under), near = (l, a, x, b) => live.filter(p => !p.dead && Math.abs(p.l - l) <= a && Math.abs(p.x - x) < b);
    for (const u of [...this.units]) { const h = HOUSE[u.k], X = u.c + .5; u.hit = Math.max(0, (u.hit || 0) - dt); if (u.jam > 0) { u.jam -= dt; continue; } if (this.off[u.l] > 0) continue;
      const fast = u.k !== 'coffee' && this.units.some(o => o.k === 'coffee' && !(o.jam > 0) && !this.off[o.l] && Math.abs(o.l - u.l) < 2 && Math.abs(o.c - u.c) < 2) ? 1.7 : 1; u.fast = fast > 1; const d = dt * fast, tick = () => { u.t -= d; if (u.t > 0) return false; u.t += .5; return true; };
      // bitten from the next lane? Then it turns and fights that pest
      const side = live.find(p => !p.dead && p.bite === u.id && p.l !== u.l), ahead = l => live.some(p => !p.dead && p.l === l && p.x > X && p.x < COLS + .3);
      if (u.k === 'lamp') { u.t -= d; if (u.t <= 0) { u.t = h.every; const s = { id: this.id++, x: X, l: u.l, life: 7 }; this.sparks.push(s); this.ev.push(['glow', u, s]); } }
      else if (h.shot) { if (u.more > 0 && (u.more -= dt) <= 0) this.shoot(u, h.shot, u.l, h.dmg, u.tg ? { tg: u.tg } : 0); u.t = Math.max(0, u.t - d); const L = u.k === 'speaker' ? [u.l - 1, u.l, u.l + 1].filter(l => l >= 0 && l < LANES) : [u.l]; if (!u.t && (side || L.some(ahead))) { u.t = h.every; this.stats.shots++; this.ev.push(['shoot', u]); u.tg = side ? side.id : 0; if (side) this.shoot(u, h.shot, u.l, h.dmg, { tg: side.id }); else for (const l of L) this.shoot(u, h.shot, l, h.dmg, l !== u.l ? { from: u.l } : 0); if (u.k === 'stapler') u.more = .16; } }
      else if (u.k === 'printer') { u.t = Math.max(0, u.t - d); if (!u.t) { let b = null, bs = 1e9; for (const p of live) if (!p.dead && p.x < COLS + .3) { const s = Math.abs(p.x - X) + Math.abs(p.l - u.l) - (PESTS[p.k].fly ? 20 : 0); if (s < bs) { bs = s; b = p; } } if (b) { u.t = h.every; this.stats.shots++; this.ev.push(['shoot', u]); this.shoot(u, 'paper', u.l, h.dmg, { tg: b.id }); } } }
      else if (u.k === 'vending') { u.t = Math.max(0, u.t - d); if (!u.t) { let b = side; if (!b) for (const p of live) if (!p.dead && p.l === u.l && p.x > X && p.x < COLS + .3 && (!b || p.x < b.x)) b = p; if (b) { u.t = h.every; this.stats.shots++; this.ev.push(['shoot', u]); this.shoot(u, 'can', u.l, h.dmg, { a: 0, x0: X, tx: b.x - (b.bite || b.stun > 0 ? 0 : PESTS[b.k].v * .8), tl: b.l }); } } }
      else if (u.k === 'phone') { u.t = Math.max(0, u.t - d); if (!u.t) { const L = near(u.l, 1, X, 2.4); if (L.length) { u.t = h.every; for (const p of L) p.stun = Math.max(p.stun, 1.8); this.ev.push(['ring', u]); } } }
      else if (u.k === 'boombox') { u.t = Math.max(0, u.t - d); if (!u.t) { const L = near(u.l, 1, X, 1.9).filter(p => p.x > X - .3 && (p.shoved || 0) < 3); if (L.length) { u.t = h.every; for (const p of L) p.shoved = (p.shoved || 0) + 1, p.push = p.k === 'raccoon' || p.k === 'snail' ? .5 : 1.3; this.ev.push(['bass', u]); } } }
      else if (u.k === 'grill') { const L = live.filter(p => !p.dead && (p === side || (p.l === u.l && p.x > X - .2 && p.x < X + 2.5))); u.burn = L.length > 0; if (tick() && L.length) { for (const p of L) this.hurt(p, h.dmg, 'fire'); this.ev.push(['flame', u, side ? side.l - u.l : 0]); } }
      else if (u.k === 'iron') { if (tick()) for (const p of near(u.l, 0, X, .6)) if (!PESTS[p.k].fly) { this.hurt(p, h.dmg, 'fire'); this.ev.push(['sizzle', u, p]); } }
      else if (u.k === 'blender') { u.t = Math.max(0, u.t - d); if (!u.t) { const b = side || live.find(p => !p.dead && p.l === u.l && Math.abs(p.x - X) < 1.0); if (b) { u.t = h.every; this.ev.push(['grind', u, b]); this.hurt(b, h.dmg, 'grind'); } } else if (u.t > h.every - .1) u.t -= 0; }
      else if (u.k === 'tv') { for (const p of live) if (!p.dead && !p.tv && !PESTS[p.k].fly && Math.abs(p.l - u.l) === 1 && p.x - X > -.2 && p.x - X < 1.7) { p.tv = 1; p.l = u.l; this.ev.push(['tune', u, p]); } }
      else if (u.k === 'microwave' || u.k === 'ice') { if (!u.arm && (side || live.some(p => !p.dead && p.l === u.l && Math.abs(p.x - X) < 1.1))) { u.arm = 1; this.ev.push(['arm', u]); } if (u.arm) { u.arm -= d; if (u.arm <= 0) { if (u.k === 'ice') { this.spend(u, 'freeze'); for (const p of live) if (!p.dead) { p.stun = Math.max(p.stun, 3.5); p.ice = p.stun; p.slow = 7; } } else { this.spend(u, 'boom'); for (const p of near(u.l, 1, X, 1.65)) this.hurt(p, h.dmg, 'boom'); } } } } }
    // ---- shots
    for (const s of this.shots) { if (s.k === 'can') { s.a += dt / .8; s.x = s.x0 + (s.tx - s.x0) * s.a; if (s.a >= 1) { s.gone = true; this.ev.push(['splash', s]); for (const p of near(s.tl, 1, s.tx, 1)) this.hurt(p, p.l === s.tl ? s.d : s.d / 2, 'boom'); } continue; }
      let b = null; if (s.tg) { b = live.find(p => p.id === s.tg && !p.dead); if (!b) { s.gone = true; continue; } const dx = b.x - s.x, dl = b.l - s.l, m = Math.hypot(dx, dl), v = 5.2 * dt; if (m > v + .25) { s.x += dx / m * v; s.l += dl / m * v; b = null; } }
      else { s.x += 5.2 * dt; for (const p of live) if (!p.dead && p.l === s.l && p.x <= s.x + .12 && p.x > s.x - .5 && (!b || p.x < b.x)) b = p; }
      if (b) { s.gone = true; this.ev.push(['hit', b, s]); this.hurt(b, s.d, 'shot'); if (s.k === 'cold') b.slow = Math.max(b.slow, 2.6); } else if (s.x > COLS + .8) s.gone = true; } this.shots = this.shots.filter(s => !s.gone);
    // ---- pests. When a wave drags on they get hungry: faster and faster after 40 seconds
    const rush = this.t > 40 ? Math.min(4, 1 + (this.t - 40) / 15) : 1; if (rush > 1 && !this.hungry) { this.hungry = true; this.ev.push(['hungry']); }
    for (const p of [...this.pests]) { if (p.dead) continue; const q = PESTS[p.k]; p.hit = Math.max(0, (p.hit || 0) - dt); p.slow = Math.max(0, p.slow - dt); if (p.push > 0) { const m = Math.min(p.push, 5 * dt); p.push -= m; p.x = Math.min(COLS + .2, p.x + m); p.bite = 0; continue; } if (p.stun > 0) { p.stun -= dt; p.bite = 0; if (p.stun <= 0) p.ice = 0; continue; }
      const buzz = p.k !== 'bumblebee' && live.some(o => o.k === 'bumblebee' && !o.dead && Math.abs(o.l - p.l) < 2 && Math.abs(o.x - p.x) < 2.1), k = (p.slow ? .55 : 1) * (buzz ? 1.4 : 1) * rush; p.buzz = buzz;
      if (p.hop > 0) { const m = Math.min(p.hop, 3.6 * dt); p.hop -= m; p.x -= m; continue; }
      if (p.k === 'worm' && !p.up) { const L = this.units.filter(u => u.l === p.l && !HOUSE[u.k].flat), to = L.length ? Math.max(.02, Math.min(...L.map(u => u.c)) - .1) : 1.5; p.under = true; p.x -= q.v * k * dt; if (p.x <= to) { p.x = to; p.up = 1; p.under = false; p.dir = L.length ? 1 : -1; p.stun = .5; this.ev.push(['dig', p]); } continue; }
      if (p.k === 'pigeon') { if (p.grab) { p.grab -= dt * k; const u = this.units.find(u => u.id === p.want); if (!u) p.grab = 0; else { p.x += (u.c + .5 - p.x) * Math.min(1, dt * 6); if (p.grab <= 0) { this.wreck(u, 'pigeon'); p.dead = true; p.fled = true; this.ev.push(['fled', p]); } } if (p.grab <= 0) p.grab = 0; continue; } const u = this.units.filter(u => u.l === p.l && !HOUSE[u.k].wall && !HOUSE[u.k].flat && u.c + .5 < p.x + .3).sort((a, b) => b.c - a.c)[0]; if (!u && !this.units.some(u => u.l === p.l && HOUSE[u.k].tall && u.c < p.x)) { p.dead = true; p.fled = true; this.ev.push(['fled', p]); continue; } if (u && p.x - u.c - .5 < .15) { p.want = u.id; p.grab = 1.5; this.ev.push(['grab', u]); continue; } }
      p.t2 = (p.t2 || 0) + dt * (p.slow ? .55 : 1);
      if (p.k === 'firefly' && p.t2 > 4) { p.t2 = 0; if (this.power > 0) { this.power--; this.ev.push(['drain', p]); } }
      if (p.k === 'ladybird' && p.t2 > .5) { p.t2 = 0; let any = 0; for (const o of near(p.l, 1, p.x, 1.7)) if (o !== p && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + 1); any = 1; } if (any) this.ev.push(['heal', p]); }
      if (p.k === 'queen' && p.t2 > 5.5) { p.t2 = 0; for (let i = 0; i < 2; i++) this.pests.push(this.make('ants', p.l, p.x - .5 + i * .25, i)); this.ev.push(['call', p]); }
      if (p.k === 'spider' && p.t2 > 4) { let b = null; for (const u of this.units) if (u.l === p.l && u.c + .5 < p.x && p.x - u.c < 5 && !HOUSE[u.k].wall && (!b || u.c > b.c)) b = u; if (b) { p.t2 = 0; b.jam = 3.2; this.ev.push(['web', p, b]); } }
      // who is in the way? Failing that, and with nothing left ahead in its own lane, it stops for an appliance right beside it
      let b = null, clear = true; for (const u of this.units) { if (u.l !== p.l || !this.food(p, u)) continue; const d = p.dir < 0 ? p.x - (u.c + .5) : u.c + .5 - p.x; if (d > -.2) clear = false; if (d < .72 && d > -.2 && (!b || (u.c - b.c) * p.dir < 0)) b = u; }
      p.over = q.fly && this.units.some(u => u.l === p.l && !HOUSE[u.k].flat && Math.abs(p.x - u.c - .5) < .95 && !this.food(p, u)); p.turn = 0;
      if (b && p.k === 'hopper' && !p.hopped && !HOUSE[b.k].tall) { p.hopped = 1; p.hop = 1.5; this.ev.push(['hop', p]); continue; }
      if (!b && clear) for (const u of this.units) if (Math.abs(u.l - p.l) === 1 && this.food(p, u) && Math.abs(p.x - u.c - .5) < .3 && (!b || u.l > b.l)) { b = u; p.turn = u.l - p.l; }
      if (b && !p.bite && p.turn) this.ev.push(['turn', p]); p.bite = b ? b.id : 0;
      if (b) { const h = HOUSE[b.k]; if (b.k === 'fridge') p.slow = Math.max(p.slow, .8); if (b.k === 'stove' && !this.off[b.l] && !(b.jam > 0)) this.hurt(p, .8 * dt, 'fire');
        if (q.throws || q.hits) { p.t -= dt / (q.throws || 1.7) * k; if (p.t <= 0) { p.t = 1; if (q.throws) this.wreck(b, 'raccoon'); else { b.hp -= q.hits; b.hit = .3; this.ev.push(['slash', p, b]); if (b.hp <= 0) this.wreck(b, p.k); } } }
        else { const d = q.bite * k * dt; b.hp -= d; b.hit = .1; if (this.count(b.l) > PLUGS && !this.off[b.l]) { this.load[b.l] += d; if (this.load[b.l] > 9) { this.load[b.l] = 0; this.trip(b.l, 4, 'over'); } } if (b.hp <= 0) this.wreck(b, p.k); } }
      else { if (clear && p.dir > 0) p.dir = -1; p.x += q.v * k * dt * p.dir; if (p.dir < 0 && p.x < -.1 && !this.vac[p.l].used) { const v = this.vac[p.l]; v.used = true; v.go = 1; this.ev.push(['vac', v]); } if (p.x < -.75) { this.phase = 'over'; this.winner = 'pests'; this.ev.push(['cake', p]); return; } } }
    for (const v of this.vac) if (v.go) { v.x += 7 * dt; for (const p of this.pests) if (!p.dead && !p.under && p.l === v.l && p.x < v.x + .5 && p.x > v.x - .9) { p.shell = 0; if (p.k === 'raccoon' && p.hp > 26) { p.hp -= 26; p.x += 1.4; p.stun = 2; v.go = 0; v.x = 99; } else this.hurt(p, 99, 'vac'); } if (v.x > COLS + 1) { v.go = 0; v.x = 99; } }
    this.pests = this.pests.filter(p => !p.dead); for (const s of this.sparks) s.life -= dt; this.sparks = this.sparks.filter(s => s.life > 0);
    if (!this.pests.length && !this.vac.some(v => v.go)) { this.shots = []; this.off.fill(0); this.wave++; if (this.wave >= WAVES) { this.phase = 'over'; this.winner = 'house'; this.ev.push(['safe']); } else { for (const s of [...this.sparks]) this.take(s); this.power += POWER[this.wave]; this.points = POINTS[this.wave]; for (const u of this.units) { u.hp = u.max; u.arm = 0; u.jam = 0; u.burn = false; } this.ok = { h: false, p: false }; this.phase = 'set'; this.offer = { h: this.deal('h'), p: this.deal('p') }; this.ev.push(['clear']); } }
  }
}
// ---- the computer, on either side. It never looks at what the other side has just placed
const GUN = ['toaster', 'stapler', 'aircon', 'speaker', 'printer', 'vending', 'grill'], TRAP = ['microwave', 'ice', 'iron', 'blender', 'phone', 'boombox'];
export function botHouse(g) {
  if (g.offer.h) g.pick('h', g.offer.h[Math.floor(g.rnd() * 3)]);
  const own = g.own.h, n = k => g.units.filter(u => u.k === k).length, slot = (l, a, b) => { const s = a <= b ? 1 : -1; for (let c = a; s > 0 ? c <= b : c >= b; c += s) if (!g.at(l, c)) return c; return -1; }, put = (k, l, a, b) => { const c = slot(l, a, b); return c >= 0 && g.place(k, l, c); }, order = [...Array(LANES).keys()].sort(() => g.rnd() - .5), has = (l, S) => g.units.filter(u => u.l === l && S.includes(u.k)).length; let i = 0;
  if (g.wave < 3) for (const l of order) { if (n('lamp') >= 1 + g.wave) break; if (!g.at(l, 0)) g.place('lamp', l, 0); }
  const some = S => { const L = own.filter(k => S.includes(k) && HOUSE[k].cost <= g.power); return L[Math.floor(g.rnd() * L.length)]; };
  while (g.power >= 2 && i++ < 80) { const l = [...order].sort((a, b) => has(a, GUN) * 2 + g.count(a) - has(b, GUN) * 2 - g.count(b) + (g.rnd() - .5) * 1.5)[0], full = g.count(l) >= PLUGS + (g.wave > 2 ? 1 : 0); if (full && order.every(q => g.count(q) >= PLUGS + (g.wave > 2 ? 1 : 0))) break; if (full) continue; const r = g.rnd();
    if (!has(l, GUN) || r < .4) { const k = some(GUN); if (k) put(k, l, k === 'grill' ? 3 : 1, k === 'grill' ? 1 : 3); else if (!has(l, TRAP)) { const t = some(TRAP); if (t) put(t, l, 4, 2); else put('fridge', l, 5, 4); } } else if (r < .65) { const k = some(['fridge', 'stove', 'tv']); if (k) put(k, l, 5, 4); } else if (r < .9) { const k = some(TRAP); if (k) put(k, l, k === 'iron' ? 5 : 4, 3); } else if (own.includes('coffee') && n('coffee') < 2) put('coffee', 1 + Math.floor(g.rnd() * 3), 2, 2); }
  g.ready('h');
}
export function botPests(g, style) {
  if (g.offer.p) g.pick('p', g.offer.p[Math.floor(g.rnd() * 3)]);
  const s = style ?? Math.floor(g.rnd() * 3), weak = l => g.units.reduce((n, u) => n + (u.l === l && !u.fresh ? HOUSE[u.k].cost + (GUN.includes(u.k) ? 2 : 0) : 0), 0) + g.rnd() * 6, L = [...Array(LANES).keys()].map(l => [l, weak(l)]).sort((a, b) => a[1] - b[1]).map(a => a[0]), lanes = s === 0 ? L : s === 1 ? L.slice(0, 2) : L.slice(0, 3); let i = 0;
  while (i++ < 90) { const K = g.own.p.filter(k => PESTS[k].cost <= g.points && !(PESTS[k].boss && g.nest.some(n => n.k === k))); if (!K.length) break; let k = K[Math.floor(g.rnd() * K.length)]; const big = K.filter(k => PESTS[k].cost > 6); if (big.length && g.rnd() < .5) k = big[Math.floor(g.rnd() * big.length)]; const l = (i > 40 ? L : lanes)[Math.floor(g.rnd() * (i > 40 ? LANES : lanes.length))], front = PESTS[k].hp > 8 ? [6, 7, 8] : [8, 7, 6]; for (const c of front) if (g.put(k, l, c)) break; }
  g.ready('p');
}
