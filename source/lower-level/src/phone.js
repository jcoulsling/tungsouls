// Her phone: the only light she has, a clock, a few messages and a timer. No rendering here.
// The timer is the lure: it rings wherever the phone is lying. In her hand it rings in her hand.
export const RING = 14, BAT = 45, DRAIN = .045, LAMP = .02, // per cent, and per cent a second: about 16 minutes dark, 11 and a half with the light on
   H = Math.hypot;
export function phoneReset(s, st = {}) { s.phone = { bat: st.bat === undefined ? BAT : Math.max(15, st.bat), at: 'hand', x: 0, z: 0, up: false, set: 0, left: 0, ring: 0 }; }
export const phoneHere = s => s.phone.at === 'hand';
export const canPhone = s => phoneHere(s) && !s.over && !s.task && !s.C.mode && !s.C.task && !s.C.hold && !s.job && !(s.stage && !/door|run/.test(s.stage)) && s.lift.st !== 'intro';
export function phoneDo(s, a, v) {
  const q = s.phone, P = s.P;
  if (a === 'up') { if (q.up || !canPhone(s)) { if (!phoneHere(s)) s.emit('nophone'); q.up = false; return; } q.up = true; s.emit('phoneup'); }
  else if (a === 'down') q.up = false; else if (q.bat <= 0 && /light|timer/.test(a)) { s.emit('nophone'); }
  else if (a === 'light') { if (phoneHere(s)) { P.light = !P.light; s.emit('light'); } else s.emit('nophone'); }
  else if (a === 'timer') { q.set = q.left = Math.max(3, Math.min(300, v)); q.ring = 0; s.emit('timer'); }
  else if (a === 'stop') { q.left = q.ring = 0; s.emit('ringoff'); }
  else if (a === 'put' && phoneHere(s) && !s.stage) { // set it down within arm's reach, where there is floor
    let b = null; for (const [d, t] of [[.62, 0], [.62, 1], [.62, -1], [.5, 2], [.5, -2], [.2, 0]]) { const y = P.yaw + t * .8 + (P.pushing ? -1.5 : 0), x = P.x - Math.sin(y) * d, z = P.z - Math.cos(y) * d, c = s.fix(x, z, .09); if (H(c[0], c[1]) < 1e-3) { b = [x, z]; break; } } if (!b) b = [P.x, P.z];
    q.at = 'ground'; [q.x, q.z] = b; q.up = false; P.light = false; P.act = 'reach'; P.actT = .6; P.face = Math.atan2(-(q.x - P.x), -(q.z - P.z)); s.emit('phoneput'); }
  else if (a === 'take') { q.at = 'hand'; const live = q.bat > 0; if (q.ring > 0) { q.ring = 0; s.emit('ringoff'); } P.light = live; P.act = 'reach'; P.actT = .6; s.emit('phonetake'); }
}
export function phoneStep(s, dt) {
  const q = s.phone, P = s.P; if (q.up && !canPhone(s)) q.up = false; const at = phoneHere(s) ? P : q; if (s.lift.st !== 'intro' && q.bat > 0) { const o = q.bat; q.bat = Math.max(0, o - dt * (DRAIN + (P.light ? LAMP : 0))); if (o > 10 && q.bat <= 10) s.emit('lowbat'); if (!q.bat) { P.light = false; if (q.ring > 0) s.emit('ringoff'); q.left = q.ring = 0; s.emit('deadphone'); } }
  if (q.left > 0) { q.left = Math.max(0, q.left - dt); if (!q.left) { q.ring = RING; q.rn = 0; s.emit('ring'); } }
  if (q.ring > 0) { q.ring = Math.max(0, q.ring - dt); if ((q.rn -= dt) <= 0 && !s.upstairs && !s.stage) { q.rn = 3; const M = s.M; if (!q.told) { q.told = true; M.wait = Math.min(M.wait, 1); if (M.mode === 'chase' && !phoneHere(s) && H(M.x - P.x, M.z - P.z) > 7) M.mode = 'wander'; s.noise(at.x, at.z, 60, 'alarm'); } else if (M.mode !== 'search') s.noise(at.x, at.z, 60, 'alarm'); } if (!q.ring) s.emit('ringoff'); } else q.told = false;
}
