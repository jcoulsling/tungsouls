import * as THREE from 'three';
import { gunzipSync } from 'fflate';
import { nap, oops } from './boot.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// Every asset sits in the page as <script type="a" id="path">base64</script>
const cache = {};
export const has = n => !!cache[n] || !!document.getElementById(n);
// On the web the same files come as packs: [u32 index length][index json][bytes]. onP gets 0..1.
const unzip = async b => { if (typeof DecompressionStream !== 'undefined') try { return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { } const u = gunzipSync(b); return u.buffer.slice(u.byteOffset, u.byteOffset + u.length); };
export const later = async () => { const P = window.PACKS?.filter(p => p[2]); if (P?.length) await fetchPacks(P); };
export async function boot(onP) { const P = window.PACKS?.filter(p => !p[2]); if (P) await fetchPacks(P, onP); }
async function fetchPacks(P, onP) { let got = 0; const all = P.reduce((a, p) => a + p[1], 0); await Promise.all(P.map(async ([u, n]) => { const b = await pull(u, n, d => { got += d; onP?.(got / all); }); try { const L = new DataView(b.buffer).getUint32(0, true), ix = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + L))); await Promise.all(ix.map(async ([k, a, l, z]) => { const c = b.subarray(4 + L + a, 4 + L + a + l); cache[k] = z ? await unzip(c) : c.slice().buffer; })); } catch (e) { throw oops(33, 'damaged ' + u + ': ' + e); } })); }
// one file, five tries. A try is dropped when nothing has arrived for 25 seconds, plus a moment in case the page itself was busy and has not looked yet
async function pull(u, n, tick) { let err; for (const w of [0, 700, 2000, 5000, 10000]) { if (w) await nap(w); const ctl = new AbortController(); let o = 0, t; const alive = () => { clearTimeout(t); t = setTimeout(() => { t = setTimeout(() => ctl.abort(), 3000); }, 25000); };
  try { alive(); const q = await fetch(w ? u + (u.includes('?') ? '&' : '?') + 'r=' + w : u, { signal: ctl.signal, cache: w ? 'reload' : 'default' }); if (!q.ok) throw oops(31, 'download failed ' + q.status); if (!q.body?.getReader) { const b = new Uint8Array(await q.arrayBuffer()); if (b.length !== n) throw oops(32, `wrong size ${b.length}, not ${n}`); tick(n); return b; }
    const b = new Uint8Array(n), rd = q.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); if (o + value.length > n) { ctl.abort(); throw oops(32, 'longer than ' + n); } b.set(value, o); o += value.length; tick(value.length); } if (o !== n) throw oops(32, `cut short at ${o} of ${n}`); return b;
  } catch (e) { tick(-o); err = e.code > 30 ? e : oops(31, 'download failed: ' + e); console.warn(u, err.message); } finally { clearTimeout(t); } } throw err; }
export function buf(n) {
  if (cache[n]) return cache[n]; const e = document.getElementById(n); if (!e) throw new Error('missing asset ' + n);
  const b = atob(e.textContent), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); e.textContent = ''; return cache[n] = u.buffer;
}
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }, tc = {}, pend = [];
export const settled = () => Promise.all(pend);
export let ANISO = 4; export const setAniso = a => ANISO = a;
export function tex(n, { srgb = false, repeat = true, flipY = true } = {}) {
  const k = n + srgb + repeat + flipY; if (tc[k]) return tc[k];
  const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = flipY;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO;
  const load = again => { const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; ok(); }; im.onerror = () => { if (again) load(0); else plain(); }; im.src = URL.createObjectURL(new Blob([buf(n)], { type: MIME[n.split('.').pop()] })); }; let ok;
  const plain = () => { if (t.image) return; console.warn('no picture for ' + n); t.image = new ImageData(new Uint8ClampedArray(/nor|nrm/i.test(n) ? [128, 128, 255, 255] : [128, 128, 128, 255]), 1, 1); t.needsUpdate = true; ok(); }; // one missing picture is a grey patch, not a dead game
  pend.push(new Promise(r => { ok = r; setTimeout(plain, 45000); })); load(1); return tc[k] = t;
}
const L = new GLTFLoader(), gc = {};
export const glb = n => gc[n] ||= new Promise((r, j) => L.parse(buf(n), '', r, j));
