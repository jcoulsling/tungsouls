// Some browsers (Brave, Firefox with fingerprint protection, private Safari) hand back altered pixels when a page reads a 2D canvas. The lightmaps are unpacked that way,
// and there one wrong bit is the wrong lamp. So: test whether reading is honest, and if not let the graphics card unpack them; nothing is read back then.
import * as THREE from 'three';
let ok = null; export function honest() {
  if (ok !== null) return ok; try { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }), v = i => [i * 37 & 255, i * 91 & 255, i * 53 & 255]; for (let i = 0; i < 1024; i++) { x.fillStyle = `rgb(${v(i)})`; x.fillRect(i & 31, i >> 5, 1, 1); }
    const d = x.getImageData(0, 0, 32, 32).data; ok = true; for (let i = 0; i < 1024 && ok; i++) ok = v(i).every((q, k) => q === d[i * 4 + k]); } catch { ok = false; } if (!ok) console.warn('this browser alters canvas pixels: lightmaps unpacked on the graphics card'); return ok;
}
/** Four pictures, each two grey sheets one above the other, into the eight channels of a two-layer array texture. */
export function unpackOnCard(renderer, w, h, ims) {
  const T = i => { const t = new THREE.Texture(i); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }, out = new THREE.WebGLArrayRenderTarget(w, h, 2, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const u = { a: { value: null }, b: { value: null }, h: { value: h } }, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: u, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D a,b;uniform int h;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),q=p+ivec2(0,h);o=vec4(texelFetch(a,p,0).r,texelFetch(a,q,0).r,texelFetch(b,p,0).r,texelFetch(b,q,0).r);}' });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), tri = new THREE.Mesh(g, m), sc = new THREE.Scene; tri.frustumCulled = false; sc.add(tri); const was = renderer.getRenderTarget(), cam = new THREE.Camera;
  for (let l = 0; l < 2; l++) { const a = T(ims[l * 2]), b = T(ims[l * 2 + 1]); u.a.value = a; u.b.value = b; renderer.setRenderTarget(out, l); renderer.render(sc, cam); a.dispose(); b.dispose(); } renderer.setRenderTarget(was); m.dispose(); g.dispose(); return out.texture;
}
