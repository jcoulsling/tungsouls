import * as THREE from 'three';
import { tex } from './assets.js';
const C = { cache: {} };
export const MATS = C.cache;             // every shared material by name; lighting may tune values here
const T = (n, s) => tex(`tx/${n}.jpg`, { srgb: s });
// Photo-scanned surface laid out in world metres. Breaks up tiling with a second, rotated, larger sample and adds ceiling-down streaks.
export function photo(key, n, { tile = 2.4, tint = '#ffffff', rough = 1, metal = 0, nor = 1, streak = 0, macro = .5, sat = 1, extra } = {}) {
  if (C.cache[key]) return C.cache[key];
  const arm = T(n + '_arm'), m = new THREE.MeshStandardMaterial({ map: T(n + '_diff', true), normalMap: T(n + '_nor_gl'), roughnessMap: arm, aoMap: arm, color: tint, roughness: rough, metalness: metal, name: key });
  if (metal) m.metalnessMap = arm; m.normalScale.set(nor, nor);
  m.onBeforeCompile = s => {
    m.userData.shader = s; s.uniforms.uTile = { value: 1 / tile };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform float uTile;').replace('#include <uv_vertex>', `#include <uv_vertex>
      vMapUv=uv*uTile;vNormalMapUv=uv*uTile;vRoughnessMapUv=uv*uTile;vAoMapUv=uv*uTile;${metal ? 'vMetalnessMapUv=uv*uTile;' : ''}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <map_fragment>', `
      vec4 tA=texture2D(map,vMapUv);vec2 r2=mat2(.80,.60,-.60,.80)*vMapUv*.27+.37;vec3 tB=texture2D(map,r2).rgb;
      float lB=dot(tB,vec3(.33));vec3 al=tA.rgb*mix(1.,clamp(lB*3.2+.35,.45,1.5),${macro.toFixed(2)});
      al=mix(vec3(dot(al,vec3(.3,.59,.11))),al,${sat.toFixed(2)});
      ${streak ? `float st=texture2D(map,vec2(vMapUv.x*1.7,vMapUv.y*.06)).g;float dn=smoothstep(1.2,3.,vWP.y)*${streak.toFixed(2)};al*=1.-dn*smoothstep(.55,.15,st*1.2);float up=smoothstep(.55,0.,vWP.y);al*=1.-up*.45*${streak.toFixed(2)};` : ''}
      diffuseColor.rgb*=al;`);
    extra && extra(s, m);
  };
  m.customProgramCacheKey = () => key; return C.cache[key] = m;
}
// Existing low-poly model re-skinned with real scans: its own vertex colours pick the hue, the photo gives grain, rust, wear and relief. Triplanar in object space.
export function skin(key, n, { tile = .8, sat = .55, dark = .8, grime = .6, rough = [.45, .95], metal = 0, flat = false, tint = '#ffffff', emi = null, second = 'rusty_metal_04', wear = .35, map2 = 1 } = {}) {
  const k = 'skin_' + key; if (C.cache[k]) return C.cache[k];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: metal, color: tint, name: k, flatShading: flat });
  m.onBeforeCompile = s => {
    m.userData.shader = s; Object.assign(s.uniforms, { tD: { value: T(n + '_diff', true) }, tN: { value: T(n + '_nor_gl') }, tR: { value: T(n + '_arm') }, t2: { value: T(second + '_diff', true) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform mat3 normalMatrix;varying vec3 vOP;varying vec3 vON;uniform sampler2D tD,tN,tR,t2;vec3 tw;float gR;
      vec3 tri(sampler2D t,float k){return texture2D(t,vOP.zy*k).rgb*tw.x+texture2D(t,vOP.xz*k).rgb*tw.y+texture2D(t,vOP.xy*k).rgb*tw.z;}`)
      .replace('#include <color_fragment>', `tw=pow(abs(normalize(vON)),vec3(5.));tw/=tw.x+tw.y+tw.z;float kk=${(1 / tile).toFixed(3)};
      vec3 ph=tri(tD,kk),ru=tri(t2,kk*.6);float pl=dot(ph,vec3(.33)),rl=dot(ru,vec3(.5,.3,.2));vec3 vc=vColor.rgb;vc=mix(vec3(dot(vc,vec3(.3,.59,.11))),vc,${sat.toFixed(3)});
      vec3 al=vc*${dark.toFixed(3)}*mix(1.,clamp(pl*3.4,.3,1.6),${grime.toFixed(3)});float wr=smoothstep(.55,.2,pl*1.6+rl*.8)*${wear.toFixed(3)};al=mix(al,ru*.7,wr);
      diffuseColor.rgb*=al;gR=mix(${rough[0].toFixed(3)},${rough[1].toFixed(3)},clamp(tri(tR,kk).g*.7+wr,0.,1.));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', `{vec3 nx=texture2D(tN,vOP.zy*kk).xyz*2.-1.,ny=texture2D(tN,vOP.xz*kk).xyz*2.-1.,nz=texture2D(tN,vOP.xy*kk).xyz*2.-1.;vec3 b=vec3(0.,nx.y,nx.x)*tw.x+vec3(ny.x,0.,ny.y)*tw.y+vec3(nz.x,nz.y,0.)*tw.z;normal=normalize(normal+normalMatrix*b*.55);}`);
    if (emi) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{float e=${emi};totalEmissiveRadiance+=vColor.rgb*e;}`);
  };
  m.customProgramCacheKey = () => k; return C.cache[k] = m;
}
