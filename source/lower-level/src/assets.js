import * as THREE from 'three';
import { gunzipSync } from 'fflate';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// Every asset sits in the page as <script type="a" id="path">base64</script>
const cache = {};
export const has = n => !!cache[n] || !!document.getElementById(n);
// On the web the same files come as packs: [u32 index length][index json][bytes]. onP gets 0..1.
const unzip = async b => { if (typeof DecompressionStream !== 'undefined') try { return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { } const u = gunzipSync(b); return u.buffer.slice(u.byteOffset, u.byteOffset + u.length); };
export const later = async () => { const P = window.PACKS?.filter(p => p[2]); if (P?.length) await fetchPacks(P); };
export async function boot(onP) { const P = window.PACKS?.filter(p => !p[2]); if (P) await fetchPacks(P, onP); }
async function fetchPacks(P, onP) { let got = 0; const all = P.reduce((a, p) => a + p[1], 0); await Promise.all(P.map(async ([u, n]) => { const q = await fetch(u); if (!q.ok) throw new Error('download failed ' + q.status); const b = new Uint8Array(n), rd = q.body.getReader(); let o = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; b.set(value, o); o += value.length; got += value.length; onP?.(got / all); } if (o !== n) throw new Error('download cut short'); const L = new DataView(b.buffer).getUint32(0, true), ix = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + L))); await Promise.all(ix.map(async ([k, a, l, z]) => { const c = b.subarray(4 + L + a, 4 + L + a + l); cache[k] = z ? await unzip(c) : c.slice().buffer; })); })); }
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
  const url = URL.createObjectURL(new Blob([buf(n)], { type: MIME[n.split('.').pop()] })), im = new Image();
  pend.push(new Promise((r, j) => { im.onload = () => { t.image = im; t.needsUpdate = true; r(); }; im.onerror = () => j(new Error('bad image ' + n)); })); im.src = url; return tc[k] = t;
}
const L = new GLTFLoader(), gc = {};
export const glb = n => gc[n] ||= new Promise((r, j) => L.parse(buf(n), '', r, j));
