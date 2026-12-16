// The three ways a body is looked at, and what each does to whatever it is made of.
//
//   room   the gallery's own lamps: what everything else in this folder is drawn for
//   black  the lamps down and a black light up: bone answers in a cold violet, living tissue
//          in its own colour made vivid, and whatever is marked on either glows
//   xray   nothing is solid: every surface is a faint film that brightens where it turns
//          edge-on, so that what moves inside a body, and between two, can be seen
//
// Every material of every body is passed through `lit` once, when it is made. The stage
// turns the lights; nothing else needs to know.

import * as THREE from 'three';

export type Mode = 'room' | 'black' | 'xray';

/** shared by every material on the page: how far the black light is up, whether it is the X-ray, and the time */
export const LIGHT = { uBlack: { value: 0 }, uXray: { value: 0 }, uTime: { value: 0 }, mode: 'room' as Mode };

/** Where the visitor's pointer falls among the bodies, in the room, and how far it is felt (0 when it is nowhere near one). Hairs lean from it, as from a current. */
export const TOUCH = { at: new THREE.Vector3(), power: 0 };

/** bone, living tissue, or one of the small things that live on either */
export type Kind = 'bone' | 'flesh' | 'small';

interface Kept { transparent: boolean; depthWrite: boolean; blending: THREE.Blending }
const kept = new Map<THREE.Material, Kept>();
const watchers = new Set<(mode: Mode) => void>();

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];

/**
 * Add to a material's shader, after whatever was added before. `name` says what was added:
 * two materials share a compiled program only when all their names agree.
 */
export function patch(mat: THREE.Material, name: string, fn: (sh: Shader) => void) {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => { before.call(mat, sh, renderer); fn(sh); };
  const key = `${mat.userData.key ?? ''}|${name}`;
  mat.userData.key = key;
  mat.customProgramCacheKey = () => key;
}

// under black light: how far it answers in its own colour (the rest is violet), how bright all over, how much more at its edges, and how bright its marks
const FLUO: Record<Kind, [number, number, number, number]> = { bone: [0.12, 0.07, 0.34, 1.7], flesh: [1, 0.34, 0.7, 1.05], small: [1, 0.95, 0.6, 0] };
// in the X-ray: how far it is the X-ray's own blue (the rest is its own colour), how bright all over, how much more at its edges, and how sharply
const FILM: Record<Kind, [number, number, number, number]> = { bone: [0.9, 0.012, 0.5, 2.4], flesh: [0.3, 0.02, 0.4, 2], small: [0.2, 0.05, 0.3, 1.5] };

function dress(mat: THREE.Material) {
  const k = kept.get(mat);
  if (!k) return;
  const x = LIGHT.mode === 'xray';
  mat.transparent = x || k.transparent;
  mat.depthWrite = x ? false : k.depthWrite;
  mat.blending = x ? THREE.AdditiveBlending : k.blending;
  mat.needsUpdate = true;
}

/**
 * Make a material answer to the lights. `glow` is the colour its marks take under black
 * light (the veins of a tissue, the web in a skeleton): left out, they glow as the rest does.
 * Call it last, when the material is otherwise finished.
 */
export function lit<M extends THREE.Material>(mat: M, kind: Kind, glow?: THREE.ColorRepresentation): M {
  const u = {
    uBlack: LIGHT.uBlack, uXray: LIGHT.uXray,
    uFl: { value: new THREE.Vector4(...FLUO[kind]) }, uXr: { value: new THREE.Vector4(...FILM[kind]) },
    uMarkGlow: { value: new THREE.Color(glow ?? 0xffffff) }, uMarkOwn: { value: glow === undefined ? 1 : 0 },
    // how the body it belongs to is: where something that harms it came in and how far that has spread (0 for not at all),
    // how much it shows there, and how well fed it is (see `Body.ail` and `Body.vigour`)
    uAil: { value: new THREE.Vector4(0, 0, 0, 0) }, uAilK: { value: kind === 'bone' ? 0.75 : 1 }, uVig: { value: 0 },
    // how far it is nacre, as the inside of a shell is: 0 for not at all (set as `userData.pearl` by whatever made the material)
    uPearl: { value: (mat.userData.pearl as number | undefined) ?? 0 },
  };
  mat.userData.light = u;
  patch(mat, 'lit', (sh) => {
    Object.assign(sh.uniforms, u);
    // (where each point is in its body's own space, so that what spreads through the body spreads through all of it alike)
    const placed = sh.vertexShader.includes('#include <project_vertex>');
    if (placed) sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLtObj;')
      .replace('#include <project_vertex>', '#ifdef USE_INSTANCING\nvLtObj = (instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvLtObj = transformed;\n#endif\n#include <project_vertex>');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBlack;\nuniform float uXray;\nuniform vec4 uFl;\nuniform vec4 uXr;\nuniform vec3 uMarkGlow;\nuniform float uMarkOwn;\n' +
        'uniform vec4 uAil;\nuniform float uAilK;\nuniform float uVig;\nuniform float uPearl;\n' + (placed ? 'varying vec3 vLtObj;\n' : 'const vec3 vLtObj = vec3(0.0);\n') +
        '/* what is marked on it, 0 to 1: set by whatever draws its skin, read by the black light */\nfloat ltMark = 0.0;\n/* how far gone it is here, 0 to 1 */\nfloat ltAil = 0.0;')
      // fed, its colours deepen. Poisoned, they go out of it from where the poison came in: grey-green, in blotches, with a ragged edge
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        '{ float ltG = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\n' +
        '  diffuseColor.rgb = max(vec3(0.0), mix(vec3(ltG), diffuseColor.rgb, 1.0 + 0.45 * uVig));\n' +
        '  if (uAil.w > 0.0) {\n' +
        '    float ltR = sin(vLtObj.x * 23.0 + 1.0) * sin(vLtObj.y * 19.0 + 2.0) * sin(vLtObj.z * 21.0) + 0.5 * sin(vLtObj.x * 61.0) * sin(vLtObj.y * 57.0) * sin(vLtObj.z * 53.0);\n' +
        '    ltAil = smoothstep(uAil.w, uAil.w * 0.6, distance(vLtObj, uAil.xyz) + 0.11 * ltR) * uAilK;\n' +
        '    float ltB = smoothstep(0.25, 0.6, sin(vLtObj.x * 44.0 + 3.0 * ltR) * sin(vLtObj.y * 41.0) * sin(vLtObj.z * 47.0));\n' +
        '    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(ltG) * vec3(0.6, 0.66, 0.5), vec3(0.1, 0.13, 0.09), 0.25 + 0.6 * ltB), ltAil * 0.9); } }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
        'if (uBlack > 0.0) { float ltE = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        // (its own colour, with the grey taken out of it: fluorescence is never dull)
        '  vec3 ltOwn = diffuseColor.rgb; float ltLow = min(ltOwn.r, min(ltOwn.g, ltOwn.b)); ltOwn = (ltOwn - ltLow * 0.7) * 1.9;\n' +
        '  vec3 ltCol = mix(vec3(0.3, 0.22, 1.0), ltOwn, uFl.x);\n' +
        '  totalEmissiveRadiance += uBlack * (ltCol * (uFl.y + uFl.z * pow(ltE, 1.5)) + mix(uMarkGlow, ltOwn * 1.6 + 0.12, uMarkOwn) * ltMark * uFl.w);\n' +
        // (and what has poisoned it shows up violet)
        '  totalEmissiveRadiance += uBlack * ltAil * vec3(0.55, 0.08, 0.85) * (0.25 + 0.6 * pow(ltE, 1.5)); }')
      // whatever light it gives of its own goes out where it is poisoned, and is a little more where it is fed
      // Nacre. Thin layers, laid down one on another, send back one colour or another by how
      // steeply they are looked through: so the colour goes round the form as it turns, rose to
      // green to blue, always pale, and strongest where the surface turns away
      .replace('#include <opaque_fragment>', 'if (uPearl > 0.0) {\n' +
        '  float ltF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  float ltT = ltF * 1.25 + 0.2 * sin(vLtObj.x * 3.1 + vLtObj.y * 2.3 + 1.0) * sin(vLtObj.z * 2.7 - vLtObj.y * 1.9) + 0.07 * sin(vLtObj.x * 11.0 + vLtObj.z * 9.0) * sin(vLtObj.y * 13.0);\n' +
        '  vec3 ltHue = 0.5 + 0.5 * cos(6.2832 * (ltT + vec3(0.02, 0.36, 0.68)));\n' +
        '  float ltK = uPearl * (0.3 + 0.7 * smoothstep(0.05, 0.75, ltF));\n' +
        '  float ltL = dot(outgoingLight, vec3(0.3, 0.55, 0.15));\n' +
        '  outgoingLight = mix(outgoingLight, outgoingLight * mix(vec3(1.0), ltHue * 1.5, 0.62) + ltHue * ltL * 0.22 * ltF, ltK);\n' +
        '}\n' +
        'outgoingLight *= (1.0 - 0.5 * ltAil * (1.0 - uBlack)) * (1.0 + 0.18 * uVig);\n#include <opaque_fragment>')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' +
        // (by the way the surface itself faces, not by what is drawn on it: a film has no grain)
        'if (uXray > 0.0) { float ltE = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));\n' +
        '  vec3 ltX = mix(diffuseColor.rgb, vec3(0.5, 0.74, 1.0), uXr.x) * (uXr.y + uXr.z * pow(ltE, uXr.w));\n' +
        '  gl_FragColor = mix(gl_FragColor, vec4(ltX, 1.0), uXray); }');
  });
  kept.set(mat, { transparent: mat.transparent, depthWrite: mat.depthWrite, blending: mat.blending });
  mat.addEventListener('dispose', () => kept.delete(mat));
  if (LIGHT.mode === 'xray') dress(mat);
  return mat;
}

/** Turn the lights. Called by the stage, at the dark moment between one light and the next. */
export function setMode(mode: Mode) {
  if (mode === LIGHT.mode) return;
  const was = LIGHT.mode;
  LIGHT.mode = mode;
  LIGHT.uXray.value = mode === 'xray' ? 1 : 0;
  if (mode === 'xray' || was === 'xray') for (const mat of kept.keys()) dress(mat);
  for (const w of watchers) w(mode);
}

/** Be told when the lights are turned. Gives back how to stop being told. */
export function watch(fn: (mode: Mode) => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}
