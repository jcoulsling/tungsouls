// Getting started on machines that do not play along. Everything here is about never ending on a dead black page.
//
// WHAT THE NUMBER ON THE SICK-COMPUTER SCREEN MEANS (keep notes/start-codes.md in step)
//  11 the browser could not read the game's code (very old), or it stopped in its first lines      12 the code stopped before the start began
//  21 no WebGL: switched off, or no usable graphics driver              22 WebGL refused, and the graphics card has given up here before: Chrome stops handing it out after a few crashes until it is quit and opened again
//  23 only old WebGL 1, the game needs 2                                24 graphics card gave up while starting, in the lightest mode too
//  25 a WebGL context came but was unusable                             26 graphics card gave up again soon after starting, in the lightest mode too
//  31 download failed (offline, blocked, server)                        32 download has the wrong size (cut short, or page older than the files)      33 download is damaged
//  41 pictures   42 level   43 people   44 animals   45 light   46 first picture   47 controls and the rest
//  51 nothing has moved for two minutes
//
// HOW LIGHT THE GRAPHICS START: 0 as chosen, 1 lowest quality, 2 no effects (light.simple), 3 no effects, fewer pixels, power-saving graphics chip.
// Each time the graphics card gives up the page starts again one step lighter, and remembers that for three days. The step also travels in the address, for browsers that keep nothing.
import { WebGLRenderer, AgXToneMapping, HalfFloatType, FloatType, UnsignedByteType } from 'three';
export const nap = t => new Promise(r => setTimeout(r, t));
export const oops = (code, msg) => Object.assign(new Error(msg), { code });
const drawer = n => { try { return window[n]; } catch { return null; } };
export function keep(where, k, v) { try { const s = drawer(where + 'Storage'); if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch { } return null; }
const Q = new URLSearchParams(location.search), HOLD = 3 * 864e5, KEY = 'lowerlevel-lite', KEY2 = 'lowerlevel-starting';
const remember = n => keep('local', KEY, n + ',' + Date.now()), again = Q.has('re'), hand = Q.has('lite'); // came here by itself / with the step in the address
const BLOCK = /blocked|caused context loss|lost at once/i, TROUBLE = Date.now() - (keep('local', KEY) || '').split(',')[1] < HOLD; // the graphics card has given up here in the last days
export const LITE = (() => {
  let n = 0; if (hand) n = +Q.get('lite'); else { const [a, t] = (keep('local', KEY) || '').split(','); if (Date.now() - t < HOLD) n = +a; if (!t && keep('local', 'lowerlevel-cap') && keep('local', 'lowerlevel-q') === '0' && !matchMedia('(pointer:coarse)').matches) { n = 2; remember(2); } // the version before this one left these marks when the card gave up: on a computer, start without effects at once
    const old = +keep('session', 'll-lost'); if (old) { n = Math.max(n, Math.min(old, 2)); keep('session', 'll-lost', null); }
    const [c, u] = (keep('local', KEY2) || '').split(','); if (+c > 1 && Date.now() - u < 6e5) n = Math.max(n, +c > 3 ? 2 : 1); } // twice it began and never finished: a browser that froze or was closed in despair
  return Math.max(0, Math.min(3, n | 0)) || 0; })();
if (hand || again) try { for (const k of ['lite', 're', 't']) Q.delete(k); history.replaceState(null, '', location.pathname + (Q + '' ? '?' + Q : '') + location.hash); } catch { }
function go(n, self) { const q = new URLSearchParams(Q); q.set('lite', n); if (self) q.set('re', 1); q.set('t', Date.now()); location.replace(location.pathname + '?' + q); }

export function fail(G, code, e) {
  if (G.failed) return; G.failed = code; G.error = String(e || code); console.error('Lower Level could not start. Code ' + code, '| step', LITE, '|', e?.stack || e || '', '|', G.why || ''); window.FAIL(code, () => go(3));
  if (code === 21 || code === 22) { let n = 0; const t = setInterval(() => { if (document.hidden) return; if (++n > 30) clearInterval(t); else if (glOk()) { clearInterval(t); go(3); } }, 10000); } // a browser that refuses after a reset forgives after a minute or two
}
const glOk = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/** The graphics card gave up. Start again, lighter: straight to no effects if it happened early, because Chrome refuses all WebGL after two or three crashes; only when the lightest start fails too is there something to show. */
export function lost(G) {
  if (G.lost || G.failed) return; G.lost = true; console.error('graphics context lost', G.ready ? 'in play' : 'while starting', '| step', LITE);
  if (G.ready && document.hidden) { const f = () => { if (!document.hidden) go(LITE); }; document.addEventListener('visibilitychange', f); return; } // phones and tablets take it away in the background: nothing is wrong
  if (LITE > 2 && !(performance.now() - G.since > 60000)) { fail(G, G.ready ? 26 : 24); return; }
  const n = Math.min(3, Math.max(LITE + 1, performance.now() - G.since > 60000 ? 0 : 2)); remember(n); setTimeout(() => go(n, 1), 1200);
}
/** Anything else that stopped the start: one more go by itself, lighter, then the screen. */
export function broke(G, e) {
  let gone = G.lost; try { gone ||= G.gl?.isContextLost(); } catch { } if (gone) { lost(G); return; } const c = e?.code || G.at || 47;
  if (c > 31 && !again && !G.failed) { console.error('start failed, code ' + c + ', trying once more', e?.stack || e); go(c > 40 ? Math.max(2, LITE) : LITE, 1); return; } fail(G, c, e);
}
/** begin() when the graphics work starts, end() when the first picture is up. */
export const begin = () => { const [c, u] = (keep('local', KEY2) || '').split(','); keep('local', KEY2, (Date.now() - u < 6e5 ? +c + 1 : 1) + ',' + Date.now()); }, end = () => keep('local', KEY2, null);
export function watch(G) { let k = -1, n = 0; const t = setInterval(() => { if (G.ready || G.failed) { clearInterval(t); return; } if (G.k !== k) { k = G.k; n = 0; } else if (!document.hidden && ++n > 24) { clearInterval(t); fail(G, 51); } }, 5000); }

// ---------------------------------------------------------------- a renderer, whatever it takes
/** Tries every kind of context on a clean canvas each time (a canvas that was refused once stays refused), then waits and tries again. */
export async function gpu(G, opt) {
  let cv = document.getElementById('c'), used = false, why = '', broken = null; const order = LITE > 1 ? ['low-power', 'default', 'high-performance'] : ['high-performance', 'default', 'low-power'];
  const fresh = () => { if (used) { const n = cv.cloneNode(false); n.removeAttribute('data-engine'); cv.replaceWith(n); cv = n; } used = true; cv.addEventListener('webglcontextcreationerror', e => { why = e.statusMessage || why; }); return cv; };
  if (!window.WebGL2RenderingContext) throw oops(old1() ? 23 : 21, 'no WebGL 2 in this browser');
  const waits = [0, 600, 2000, 4000, 6000]; for (let i = 0; i < waits.length; i++) {
    const block = BLOCK.test(why); if (i > 2 && !block && !LITE) break; await nap(waits[i]);
    for (const p of order) { let R = null; try { R = new WebGLRenderer({ canvas: fresh(), antialias: false, powerPreference: p, ...opt }); } catch (e) { if (!/Error creating WebGL context/.test(e)) broken = e; continue; }
      const gl = R.getContext(); if (gl.isContextLost()) { why ||= 'lost at once'; continue; }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost(G); }); G.gl = gl; G.why = why; if (i || p !== order[0]) console.warn('graphics came at try', i + 1, p, why); floats(G, R, gl); return R; } }
  G.why = why; throw broken ? Object.assign(broken, { code: 25 }) : oops(TROUBLE || BLOCK.test(why) ? 22 : old1() ? 23 : 21, 'no WebGL context: ' + (why || 'no reason given'));
}
const old1 = () => { try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; } };
/** The picture is built in half-float targets. Where the card cannot draw into those: no effects, and what must be a target anyway (the mixed lightmap, the reflection cube) becomes 8-bit. */
function floats(G, R, gl) {
  let ok = false; try { gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); while (gl.getError() && !gl.isContextLost()); R.resetState(); } catch { }
  if (ok) return; G.noFloat = true; console.warn('no half-float targets: playing without effects');
  const set = R.setRenderTarget; R.setRenderTarget = function (t, ...a) { for (const x of t?.textures || []) if (x.type === HalfFloatType || x.type === FloatType) x.type = UnsignedByteType; return set.call(R, t, ...a); };
}
/** Shaders for the picture without effects, handed over before anything is drawn. The heavy effect shaders are never touched here: on some drivers they are what kills the card. */
export async function warmPlain(R, scene, cam, onP) {
  R.toneMapping = AgXToneMapping; R.setRenderTarget(null); const ps = [...new Set([...R.compile(scene, cam)].map(m => R.properties.get(m).currentProgram).filter(Boolean))], t0 = performance.now();
  for (;;) { const n = ps.filter(p => p.isReady()).length; onP?.(n / (ps.length || 1)); if (n >= ps.length || performance.now() - t0 > 60000) return ps.length; await nap(60); }
}
/** After the first picture: did a shader fail to build, or is the screen black from edge to edge? Then the effects go, unless it is just as black without them. */
export function check(G, R, light, draw) {
  if (light.simple) return; const gl = R.getContext(), top = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i], d[i + 1], d[i + 2]); return m; };
  const bad = R.info.programs?.filter(p => p.diagnostics && !p.diagnostics.runnable); if (bad?.length) { console.warn('shaders refused by the driver:', bad.map(p => p.name).join(' '), '- playing without effects'); light.simple = true; draw(); return; }
  if (top() > 8) return; light.simple = true; draw(); if (top() > 8) console.warn('black picture with effects - playing without'); else light.simple = false;
}
