// The run across campus: what the bus does, where she restarts, how it hunts her in the open. No rendering.
import { ZONES } from './campus.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, H = Math.hypot, yawTo = (dx, dz) => Math.atan2(-dx, -dz), wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const campus = s => s.level?.campus;
export function runReset(s) { if (s.streetSolids) { s.solids = s.streetSolids; s.streetSolids = null; } s.leg = 0; s.busT = 0; s.trail = []; s.runT = 0; s.flank = 0; }
export function runStart(s) { const C = campus(s); if (!C || s.streetSolids) return; s.streetSolids = s.solids; s.solids = s.solids.filter(q => !q.nf).concat(C.solids); s.goal = C.goal; s.trail = [[s.P.x, s.P.z]]; s.M.ti = 0; }
export function runLeg(s, n) { // begin again at the last place reached
  const Z = ZONES[n], [x, z, yaw] = Z.at, S = s.S, P = s.P, f = [-Math.sin(yaw), -Math.cos(yaw)]; s.leg = n; s.busT = 99; dropBus(s); S.x = x; S.z = z; S.yaw = P.yaw = yaw; S.v = 0; P.x = x - f[0] * 1.08; P.z = z - f[1] * 1.08; P.pushing = true; s.trail = [[P.x, P.z]]; const M = s.M; M.x = P.x - f[0] * 7; M.z = P.z - f[1] * 7; M.yaw = yaw; M.mode = 'out'; M.hold = 3; M.ti = 0; M.speed = 0; s.flank = n > 4 ? 2 : 0; save(s);
}
const mercy = s => 1 - Math.min(.24, (s.falls || 0) * .06); // caught again at the same place: a little slower each time
const dropBus = s => { const q = campus(s)?.bus.solid; if (q) s.solids = s.solids.filter(k => k !== q); };
function save(s) { const S = s.S; s.cp = { ...s.cp, x: S.x, z: S.z, yaw: S.yaw, road: true, top: false, up: false, leg: s.leg, bat: s.phone.bat, seen: 1 }; }
export function runStep(s, dt) {
  if (!campus(s) || s.over) return; const P = s.P, S = s.S; s.runT += dt; const l = s.trail[s.trail.length - 1]; if (!l || H(P.x - l[0], P.z - l[1]) > .5) { s.trail.push([P.x, P.z]); if (s.trail.length > 400) { s.trail.splice(0, 100); s.M.ti = Math.max(0, (s.M.ti || 0) - 100); } }
  if (!s.busT && P.pushing) { const b = campus(s).bus; if (H(b.from.x - S.x, b.from.z - S.z) < 13 || s.runT > 8) { s.busT = 1e-3; s.emit('busgo'); dropBus(s); if (!s.leg) save(s); } } else if (s.busT) s.busT = Math.min(99, s.busT + dt);
  for (let i = s.leg + 1; i < ZONES.length; i++) { const Z = ZONES[i]; if (Z.at && S.x > Z.at[0] && S.x < Z.x1 && S.x > Z.x0 - 4 && S.z > Z.z0 && S.z < Z.z1) { s.leg = i; s.falls = 0; save(s); s.emit('leg', i); } }
}
// can something this wide walk straight from a to b
function clear(s, x0, z0, x1, z1, r = .3) { const dx = x1 - x0, dz = z1 - z0; for (const q of s.solids) { if (q.off) continue; let a = 0, b = 1; for (const [p, d, lo, hi] of [[x0, dx, q.x0 - r, q.x1 + r], [z0, dz, q.z0 - r, q.z1 + r]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { a = 2; break; } } else { let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); } } if (a < b && a < 1 && b > 0) return false; } return true; }
const RING = { n: [[72, -48], [79, -57.6], [85, -57.8], [109.6, -57.8], [116, -57], [124.6, -49]], s: [[72, -47], [79, -39.6], [85, -39.4], [109.6, -39.4], [116, -40], [124.6, -47]] };
export function runChase(s, dt) { // true when it has moved itself
  const M = s.M, P = s.P; if (!campus(s) || M.mode !== 'chase' || !s.streetSolids) return false; const T = s.MAP.stairs, [u] = s.uv(M.x, M.z), [, pv] = s.uv(M.x, M.z); if (u < T.foot + .3 && u > T.door - 2 && Math.abs(pv) < 4) return false; const d = H(P.x - M.x, P.z - M.z);
  // round the pond it takes the other side, in plain sight, and tries to be at the far gap first
  if (!s.flank && P.x > 77 && P.x < 90 && Math.abs(P.z + 48) > 6 && M.x > 60 && d > 3.5) { s.flank = 1; M.ring = P.z < -48 ? 's' : 'n'; M.ri = 0; s.emit('flank'); }
  let tx, tz, sp; if (s.flank === 1) { const R = RING[M.ring]; while (M.ri < R.length && H(R[M.ri][0] - M.x, R[M.ri][1] - M.z) < .8) M.ri++; if (M.ri >= R.length || d < 3.6 && clear(s, M.x, M.z, P.x, P.z) || P.x > 131) { s.flank = 2; M.ti = Math.max(0, s.trail.length - 2); } else { [tx, tz] = R[M.ri]; const left = 126 - M.x, hers = Math.max(1, 127 - P.x); sp = cl(2.75 * left / hers * .93, 2.3, 4.5) * mercy(s); } }
  if (sp === undefined) { if (clear(s, M.x, M.z, P.x, P.z)) { tx = P.x; tz = P.z; M.ti = s.trail.length - 1; } else { M.ti = cl(M.ti || 0, 0, s.trail.length - 1); for (let k = s.trail.length - 1; k > M.ti; k -= 2) if (H(s.trail[k][0] - M.x, s.trail[k][1] - M.z) < 9 && clear(s, M.x, M.z, ...s.trail[k])) { M.ti = k; break; } while (M.ti < s.trail.length - 1 && H(s.trail[M.ti][0] - M.x, s.trail[M.ti][1] - M.z) < .6) M.ti++; [tx, tz] = s.trail[M.ti]; }
    sp = (d < 3.2 ? 2.12 : d < 7 ? 2.4 : d < 12 ? 2.8 : d < 20 ? 3.4 : 4.3) * mercy(s); }
  const a = tx - M.x, b = tz - M.z, L = H(a, b) || 1, y = yawTo(a, b), e = wrap(y - M.yaw); M.yaw = wrap(M.yaw + cl(e * 7, -6, 6) * dt); M.speed += cl(sp - M.speed, -5 * dt, 3.4 * dt); const v = Math.min(M.speed * dt, L); M.x += a / L * v; M.z += b / L * v; const c = s.fix(M.x, M.z, .24); M.x += c[0]; M.z += c[1]; M.look = [P.x, P.z];
  if (d < 1.05) { s.falls = (s.falls || 0) + 1; s.end('mum'); }; return true;
}
