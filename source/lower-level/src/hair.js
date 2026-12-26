// One shading model for every head of hair in the game (materials named *hair* / *long*). No samplers of its own, no uniforms, no program of its own beyond the alpha-test variant.
// The highlight: for a strand the mirror normal is whatever part of the half vector lies across the strand, so GGX is fed that instead of the card's normal and the
// round glint of a helmet becomes the soft band real hair has. Strand direction = v direction of the atlas; R of the roughness map moves the band per strand; COLOR_0 is occlusion.
import * as THREE from 'three';
const G = 'BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material )', LP = THREE.ShaderChunk.lights_physical_pars_fragment.replace('void RE_Direct_Physical(', `#ifndef HAIR_SPEC
#define HAIR_SPEC vec3(.23,.26,.35)
#endif
vec3 gHT;float gHS,gHO;
vec3 hairN(vec3 L,vec3 V,vec3 N){vec3 H=normalize(L+V),T=normalize(gHT+N*gHS);vec3 q=H-T*dot(H,T);return normalize(mix(N,q/max(length(q),1e-3),.80));}
void RE_Direct_Physical(`).replace(G, 'BRDF_GGX( directLight.direction, geometryViewDir, hairN( directLight.direction, geometryViewDir, geometryNormal ), material ) * gHO * HAIR_SPEC');
export const isHair = m => /hair|long/.test(m.name || '');
// tint: the sheen of black hair is neutral to cool even under sodium lamps; pass another for fair hair
export function hairShader(s, tint) {
  if (Array.isArray(tint)) s.fragmentShader = `#define HAIR_SPEC vec3(${tint.map(x => x.toFixed(3)).join()})\n` + s.fragmentShader;
  s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', LP)
    // thin wisps keep their width as the mip levels go up
    .replace('#include <alphatest_fragment>', '{vec2 q=fwidth(vMapUv)*1024.;diffuseColor.a*=1.+.30*clamp(log2(max(max(q.x,q.y*.5),1.)),0.,3.);}\n#include <alphatest_fragment>')
    // the engine roughens whatever has busy normals; hair would turn to felt, so most of that is taken back
    .replace('#include <lights_physical_fragment>', `roughnessFactor=mix(texelRoughness.g*roughness,roughnessFactor,.2);
#include <lights_physical_fragment>
gHT=tbn[1];gHS=(texelRoughness.r-.5)*.40+.06;
#ifdef USE_COLOR
gHO=vColor.r*vColor.r*(gl_FrontFacing?1.:.5);
#else
gHO=1.;
#endif`)
    // the engine's cloth fuzz and room light do not reach between strands: black stays black
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=.30*gHO;reflectedLight.indirectDiffuse*=.25+.75*gHO;');
}
