// How the outer body is finished: bone, as it was arrived at in the first project.
//
// It is not one flat white. It is a pale ivory that mottles, stains warm and dark down
// in its pores, and has a fine pitted grain that is drawn and not modelled. It is a
// mineral, never a metal: what shine it has is a thin worn glaze.

import * as THREE from 'three';

/** how many of the grain's units there are to the body's own size */
const GRAIN = 28;

const NOISE = `
float bnHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bnNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bnHash(i), bnHash(i + vec3(1,0,0)), f.x), mix(bnHash(i + vec3(0,1,0)), bnHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(bnHash(i + vec3(0,0,1)), bnHash(i + vec3(1,0,1)), f.x), mix(bnHash(i + vec3(0,1,1)), bnHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
/* height of the surface relief: shallow pits over a fine grain */
float bnRelief(vec3 p) {
  float n = bnNoise(p * 1.7) * 0.6 + bnNoise(p * 3.9 + 7.1) * 0.4;
  float pits = smoothstep(0.58, 0.82, n);
  return -pits * 0.9 + (bnNoise(p * 9.3) - 0.5) * 0.35;
}`;

export interface BoneLook {
  colour: number;
  roughness: number;
  /** the worn glaze over it */
  coat: number;
  /** a trace of mother-of-pearl */
  nacre: number;
  /** how deep the drawn pitting goes */
  detail: number;
  /** how far the pores stain */
  stain: number;
}

export const BONE: BoneLook = { colour: 0xf3efe6, roughness: 0.46, coat: 0.2, nacre: 0.1, detail: 0.09, stain: 1 };

export function boneMaterial(look: BoneLook = BONE): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: look.colour,
    roughness: look.roughness,
    metalness: 0,
    clearcoat: look.coat,
    clearcoatRoughness: 0.3,
    sheen: 0.4,
    sheenRoughness: 0.6,
    sheenColor: 0xfff2e0,
    iridescence: look.nacre,
    iridescenceIOR: 1.3,
    envMapIntensity: 0.8,
  });
  const detail = { value: look.detail }, stain = { value: look.stain };
  mat.userData.detail = detail;
  mat.userData.stain = stain;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = detail;
    sh.uniforms.uStain = stain;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aAO;\nvarying float vAO;\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAO = aAO;\nvObj = position * ${GRAIN.toFixed(1)};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDetail;\nuniform float uStain;\nvarying float vAO;\nvarying vec3 vObj;' + NOISE)
      // it mottles, and it stains warm and dark down in its pores
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        'diffuseColor.rgb *= mix(0.9, 1.04, bnNoise(vObj * 0.45));\n' +
        'diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.62, 0.52, 0.44), vec3(1.0), smoothstep(0.22, 0.92, vAO)), uStain);')
      // the pits and grain tilt the surface (measured a pixel to either side)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' +
        '{ float h0 = bnRelief(vObj) * uDetail;\n' +
        '  vec2 dH = vec2(bnRelief(vObj + dFdx(vObj)) * uDetail - h0, bnRelief(vObj + dFdy(vObj)) * uDetail - h0);\n' +
        `  vec3 sx = dFdx(-vViewPosition) * ${GRAIN.toFixed(1)}, sy = dFdy(-vViewPosition) * ${GRAIN.toFixed(1)};\n` +
        '  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);\n' +
        '  float det = dot(sx, r1) * faceDirection;\n' +
        '  normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }')
      // what the pores and hollows hide from the room stays in shadow
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' +
        'reflectedLight.indirectDiffuse *= vAO; reflectedLight.indirectSpecular *= vAO * vAO;\n' +
        'reflectedLight.directDiffuse *= mix(1.0, vAO, 0.55); reflectedLight.directSpecular *= mix(1.0, vAO, 0.7);');
  };
  return mat;
}
