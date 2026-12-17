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
import { LUBDUB } from './pulse';
import { SIGNAL_SHEEN, SIGNAL_SPOTS, SIGNAL_UNIFORMS } from './signal';

export type Mode = 'room' | 'black' | 'xray';

/** shared by every material on the page: how far the black light is up, whether it is the X-ray, and the time */
export const LIGHT = { uBlack: { value: 0 }, uXray: { value: 0 }, uTime: { value: 0 }, mode: 'room' as Mode };

/** Where the visitor's pointer falls among the bodies, in the room, and how far it is felt (0 when it is nowhere near one). Hairs lean from it, as from a current. */
export const TOUCH = { at: new THREE.Vector3(), power: 0 };

/** bone, living tissue, or one of the small things that live on either */
export type Kind = 'bone' | 'flesh' | 'small';

interface Kept { transparent: boolean; depthWrite: boolean; blending: THREE.Blending; forceSinglePass: boolean }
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
const FLUO: Record<Kind, [number, number, number, number]> = { bone: [0.12, 0.07, 0.34, 1.05], flesh: [1, 0.34, 0.7, 1.05], small: [1, 0.95, 0.6, 0] };
// in the X-ray: how far it is the X-ray's own blue (the rest is its own colour), how bright all over, how much more at its edges, and how sharply
const FILM: Record<Kind, [number, number, number, number]> = { bone: [0.9, 0.012, 0.5, 2.4], flesh: [0.3, 0.02, 0.4, 2], small: [0.2, 0.05, 0.3, 1.5] };

function dress(mat: THREE.Material) {
  const k = kept.get(mat);
  if (!k) return;
  const x = LIGHT.mode === 'xray';
  // Only how it is drawn changes: when, over what, and added to it. Its shader does not, so nothing is compiled as the light
  // is turned (a material told it `needsUpdate` here is built again from nothing, every one of them in the one frame: the
  // room stood still for seconds). The film is written whole in the X-ray, whatever the material was (see `lit`), so the
  // shader it already has serves. And a film is added to what is behind it, in any order: one pass of it is all there is,
  // where a two-sided material that is seen through would otherwise be drawn twice, its back and then its front.
  mat.transparent = x || k.transparent;
  mat.depthWrite = x ? false : k.depthWrite;
  mat.blending = x ? THREE.AdditiveBlending : k.blending;
  mat.forceSinglePass = x || k.forceSinglePass;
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
    // what was last done to the body it belongs to: where it was touched (in the body's own space) and how many seconds ago
    // (below 0, never); how hard, and how large the body is; and how far this material answers at all. Bone does not: it is mineral.
    // (see `Body.stir`: every material of a body shares the first two)
    uStir: { value: new THREE.Vector4(0, 0, 0, -1) }, uStirB: { value: new THREE.Vector2(0, 1) }, uStirK: { value: kind === 'bone' ? 0 : 1 },
    // what it has taken in from another body, and given: where (in the body's own space) and how far that has spread through it;
    // how much of the other's colour it holds, how far it is blistered there, how far it is drained, and how large the body is;
    // the other's colour; and how readily this material takes a stain. Bone takes a little, as it takes a dye
    // (see `Body.take` and `Body.spend`: every material of a body shares the first three)
    uGot: { value: new THREE.Vector4(0, 0, 0, 0) }, uGotB: { value: new THREE.Vector4(0, 0, 0, 1) }, uGotCol: { value: new THREE.Color(0xffffff) },
    // and what taking it has done to it, by what it was: how far it is glazed (wet and glossy), gone clear, lit, and bleached
    uGotC: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGotK: { value: kind === 'bone' ? 0.42 : kind === 'flesh' ? 0.75 : 0.55 }, uLtTime: LIGHT.uTime,
    // How far light gets through it from the lamps behind (set as `userData.thin` by whatever made the material: bone lets
    // little through unless its finish is a clear or a milky one, a bead a good deal), and how far its colour wanders
    // over the body. Nothing alive is one flat colour: it is deeper here and paler there, warmer where it is older.
    uThin: { value: (mat.userData.thin as number | undefined) ?? (kind === 'bone' ? 0.14 : kind === 'flesh' ? 0.2 : 0.5) },
    uVary: { value: (mat.userData.vary as number | undefined) ?? (kind === 'bone' ? 0 : kind === 'flesh' ? 0.6 : 1) },
    // how far the body it belongs to is dead: where it was emptied from (in the body's own space) and how far that has gone,
    // 0 to 1; and how far this material shows it. Bone shows it in its own way (`uDeadB`): it keeps its form and is
    // bleached, as dead coral is: chalk white, no sheen on it, nothing of its colour left (see `Body.dead`)
    uDead: { value: new THREE.Vector4(0, 0, 0, 0) }, uDeadK: { value: 1 }, uDeadB: { value: kind === 'bone' ? 1 : 0 },
    // The beat of the body it belongs to (see pulse.ts: every material of a body shares the first three): which way it
    // travels, where the body's middle is, and how the beat stands; and how far this material answers. Bone does not: it
    // has no blood in it.
    uPulse: { value: new THREE.Vector4(0, 0, 0, 0) }, uPulseB: { value: new THREE.Vector4(0, 0, 0, 0) }, uPulseC: { value: new THREE.Vector4(0, 0, 0, 0) },
    uPulseK: { value: kind === 'bone' ? 0 : 1 },
    // What the body it belongs to is showing in its skin (see signal.ts: every material of a body shares the first three):
    // how far its spots are open, its passing clouds, its warning face and its sheen; which way the clouds run, and how far
    // its spots flicker; and how far along the clouds are. Bone has no skin, and shows none of it.
    uSig: { value: new THREE.Vector4(0, 0, 0, 0) }, uSigB: { value: new THREE.Vector4(0, 1, 0, 0) }, uSigC: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSigK: { value: kind === 'bone' ? 0 : kind === 'flesh' ? 1 : 0.85 },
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
      .replace('#include <common>', '#include <common>\n' + SIGNAL_UNIFORMS + 'uniform float uBlack;\nuniform float uXray;\nuniform vec4 uFl;\nuniform vec4 uXr;\nuniform vec3 uMarkGlow;\nuniform float uMarkOwn;\n' +
        'uniform float uThin;\nuniform float uVary;\nuniform vec4 uAil;\nuniform float uAilK;\nuniform float uVig;\nuniform float uPearl;\nuniform vec4 uStir;\nuniform vec2 uStirB;\nuniform float uStirK;\nuniform vec4 uGot;\nuniform vec4 uGotB;\nuniform vec4 uGotC;\nuniform vec3 uGotCol;\nuniform float uGotK;\nuniform float uLtTime;\nuniform vec4 uDead;\nuniform float uDeadK;\nuniform float uDeadB;\nuniform vec4 uPulse;\nuniform vec4 uPulseB;\nuniform vec4 uPulseC;\nuniform float uPulseK;\n' + LUBDUB + '\n/* how far through a stroke of its heart it is here, 0 to 1 */\nfloat ltBeat = 0.0;\n' + (placed ? 'varying vec3 vLtObj;\n' : 'const vec3 vLtObj = vec3(0.0);\n') +
        '/* what is marked on it, 0 to 1: set by whatever draws its skin, read by the black light */\nfloat ltMark = 0.0;\n/* how far gone it is here, 0 to 1 */\nfloat ltAil = 0.0;\n' +
        '/* a number for the cell of its skin this point is in, where its skin has cells; and how far it is flushed just now, 0 to 1 */\nfloat ltCell = 0.0;\nfloat ltFlush = 0.0;\n' +
        '/* how far the other body\'s colour is in it here, how far that is its travelling edge, and how high a blister stands here: each 0 to 1 */\nfloat ltGot = 0.0;\nfloat ltEdge = 0.0;\nfloat ltBoil = 0.0;\n/* and how far it is glazed, clear, lit and bleached here */\nfloat ltGloss = 0.0;\nfloat ltClear = 0.0;\nfloat ltGlow = 0.0;\nfloat ltBleach = 0.0;\n/* how far it is dead here, 0 to 1 */\nfloat ltDead = 0.0;\n' +
        // (the nearest of a scatter of points, one to a cell of space: what a blister is drawn round. x how far, y a number of its own)
        'vec2 ltNear(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 9.0, id = 0.0;\n' +
        '  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)), c = i + g;\n' +
        '    vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);\n' +
        '    float q = length(g + 0.15 + 0.7 * h - f); if (q < d) { d = q; id = h.x; } }\n' +
        '  return vec2(d, id); }')
      // Touched, it answers, and the answer travels. Where the touch fell the colour goes out of it at once, and that
      // paleness runs outward through the body, with a ragged front, each cell of its skin in its own moment. Behind the
      // front the colour comes back deeper than it was, and gives a little light; and over some seconds that passes too.
      // (it is done after the skin is drawn, so that what is marked on the skin pales and flushes with the rest)
      // Its heart beats, and the beat is seen in its colour as it passes: where a stroke is, the blood is up, and each
      // colour is turned a little way round toward amber, by the shorter way, and lightened: violet toward rose, teal
      // toward green and yellow, red toward orange. It is turned, not mixed with another, so a body of three colours is
      // still three colours; none is turned past amber, and what is amber already only lightens.
      // (it is done after the skin is drawn, so that what is marked on the skin warms with the rest)
      .replace('#include <roughnessmap_fragment>', (placed ? SIGNAL_SPOTS : '') + 'if (uPulseC.y * uPulseK > 0.0) { vec3 plP = vLtObj - uPulseB.xyz;\n' +
        '  ltBeat = plBeat(uPulseC.x - dot(plP, uPulse.xyz) - uPulse.w * length(plP) - uPulseB.w) * uPulseC.y * uPulseK;\n' +
        '  const vec3 plK = vec3(0.57735), plW = vec3(0.6809, 0.0498, -0.7307);\n' +
        '  float plL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)), plG = dot(diffuseColor.rgb, plK);\n' +
        '  vec3 plH = diffuseColor.rgb - plK * plG; float plN = length(plH);\n' +
        '  if (plN > 0.0001) { plH /= plN;\n' +
        // (how far round it is from amber, and which way; a colour straight across from amber has no shorter way, and is left)
        '    float plCo = dot(plH, plW), plTo = atan(dot(cross(plH, plW), plK), plCo), plMost = uPulseC.z * ltBeat * smoothstep(0.0, 0.3, 1.0 + plCo);\n' +
        '    float plA = clamp(plTo, -plMost, plMost), plC = cos(plA), plS = sin(plA);\n' +
        '    vec3 plT = max(vec3(0.0), diffuseColor.rgb * plC + cross(plK, diffuseColor.rgb) * plS + plK * plG * (1.0 - plC));\n' +
        // (turned, it is as light as it was: a blue turned toward rose would otherwise come out far brighter than it went in)
        '    diffuseColor.rgb = plT * min(1.6, plL / max(0.02, dot(plT, vec3(0.3, 0.55, 0.15)))); }\n' +
        '  diffuseColor.rgb *= 1.0 + uPulseC.w * ltBeat; }\n' +
        'if (uStir.w >= 0.0 && uStirB.x * uStirK > 0.0) {\n' +
        '  float ltD = distance(vLtObj, uStir.xyz) / uStirB.y;\n' +
        '  float ltRag = sin(vLtObj.x * 9.0 + 1.0) * sin(vLtObj.y * 8.0 + 2.0) * sin(vLtObj.z * 8.5) + 0.5 * sin(vLtObj.x * 23.0) * sin(vLtObj.y * 21.0 + 1.0) * sin(vLtObj.z * 19.0);\n' +
        '  float ltT = uStir.w - (ltD + 0.1 * ltRag) / 0.85 - 0.3 * ltCell;\n' +
        '  float ltK = uStirB.x * uStirK * exp(-0.3 * ltD);\n' +
        '  float ltPale = smoothstep(0.0, 0.16, ltT) * (1.0 - smoothstep(0.3, 1.3, ltT)) * ltK;\n' +
        '  ltFlush = smoothstep(0.55, 1.6, ltT) * (1.0 - smoothstep(2.2, 6.5, ltT)) * ltK;\n' +
        '  float ltG2 = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\n' +
        // (pale is its own colour with the blood gone out of it, not white; flushed is its own colour deepened, never another)
        '  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(ltG2), 0.7) * 0.5 + 0.5 * mix(vec3(ltG2), vec3(1.0), 0.5), 0.5 * ltPale);\n' +
        '  diffuseColor.rgb = max(vec3(0.0), mix(vec3(ltG2), diffuseColor.rgb, 1.0 + 0.3 * ltFlush)) * (1.0 - 0.1 * ltFlush);\n' +
        '}\n' +
        // What it has taken from another body shows. The other's colour comes into it where they touched, and spreads from
        // there with a ragged edge, each cell of its skin taking it up in its own moment; the edge itself gives a little
        // light, as a reaction does where two things meet. What it gave shows too: the colour is gone out of it there.
        // And where what it took harms it, it is inflamed, and blisters stand on it: pale, wet, each its own size.
        'if (uGotB.x + uGotB.y + uGotB.z + dot(uGotC, vec4(1.0)) > 0.0) {\n' +
        '  float gD = distance(vLtObj, uGot.xyz) / uGotB.w, gW = uGot.w / uGotB.w;\n' +
        '  float gRag = sin(vLtObj.x * 11.0 + 2.0) * sin(vLtObj.y * 9.0 + 1.0) * sin(vLtObj.z * 10.0) + 0.5 * sin(vLtObj.x * 27.0) * sin(vLtObj.y * 23.0 + 2.0) * sin(vLtObj.z * 25.0);\n' +
        '  float gAt = gD + 0.1 * gRag + 0.16 * ltCell;\n' +
        '  float gL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\n' +
        '  if (uGotB.z > 0.0) { float gOut = (1.0 - smoothstep(0.25, 1.25, gAt)) * uGotB.z;\n' +
        '    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gL) * 0.9 + 0.1, 0.75 * gOut); }\n' +
        '  float gIn = 1.0 - smoothstep(gW * 0.6, gW, gAt), gBone = step(uGotK, 0.45), gDye = min(1.0, uGotK * (1.0 + 0.6 * gBone));\n' +
        '  ltEdge = smoothstep(gW * 0.55, gW * 0.86, gAt) * (1.0 - smoothstep(gW * 0.86, gW * 1.04, gAt)) * min(1.0, (uGotB.x + dot(uGotC, vec4(1.0))) * 2.5);\n' +
        '  ltGot = gIn * uGotB.x;\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, uGotCol * (0.4 + 1.15 * gL), ltGot * gDye);\n' +
        // What it was that came in does its own work on it, and on its skeleton most of all. Water glazes it: wet, deeper
        // in colour, and shining. Spores eat the lime out of it and leave it clear as glass (see bone.ts, where it is let
        // through). A charge lights it. And whatever harms it bleaches its bone to chalk: dead white, and no shine at all.
        '  ltGloss = gIn * uGotC.x; ltClear = gIn * uGotC.y * gBone; ltGlow = gIn * uGotC.z; ltBleach = gIn * uGotC.w * mix(0.3, 1.0, gBone);\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.99, 0.985, 0.97), 0.94 * ltBleach);\n' +
        '  { float gM = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, max(vec3(0.0), (diffuseColor.rgb - gM) * 1.6 + gM * 0.84), ltGloss); }\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, uGotCol, 0.3) * 0.62, ltClear);\n' +
        '  float gZone = (1.0 - smoothstep(0.2, 0.75, gD + 0.08 * gRag)) * uGotB.y;\n' +
        // (on bone the blisters are real ones, standing on it: see `growBoils`. These are the flesh's, drawn in its skin)
        '  if (gZone > 0.01 && gBone < 0.5) {\n' +
        '    vec2 gC = ltNear(vLtObj * (6.5 / uGotB.w));\n' +
        '    float gBig = 0.3 + 0.22 * fract(gC.y * 7.3), gUp = step(1.0 - 0.9 * gZone, fract(gC.y * 3.7));\n' +
        '    ltBoil = (1.0 - smoothstep(gBig * 0.35, gBig, gC.x)) * gUp * min(1.0, gZone * 1.6);\n' +
        '    float gRim = smoothstep(gBig * 0.8, gBig, gC.x) * (1.0 - smoothstep(gBig, gBig * 1.3, gC.x)) * gUp;\n' +
        '    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 0.74, 0.7), 0.55 * gZone * (1.0 - gBone));\n' +
        '    diffuseColor.rgb *= 1.0 - 0.4 * gRim * gZone;\n' +
        '    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1.0, 0.93, 0.78), uGotCol, 0.3), 0.8 * ltBoil);\n' +
        '  }\n' +
        '}\n' +
        // Emptied, it dies, and the colour goes out of it: from where it was emptied, outward, in blotches, and not all at
        // once. What is left is its own colour with the life gone from it, grey and a little warm, with a trace of what it
        // was in the deepest of it, as there is in a pressed flower. It dries: nothing on it shines any more.
        // (it is done after the skin is drawn, so that what is marked on the skin dies with the rest)
        'if (uDead.w > 0.0) { vec3 ltDp = vLtObj * (3.1 / uGotB.w);\n' +
        '  float ltDr = sin(ltDp.x * 2.9 + 1.0) * sin(ltDp.y * 3.3 + 2.0) * sin(ltDp.z * 3.1) + 0.5 * sin(ltDp.x * 7.3 + ltDp.y * 5.1) * sin(ltDp.z * 6.7 + 1.0);\n' +
        '  ltDead = smoothstep(0.0, 0.4, uDead.w * 3.5 - distance(vLtObj, uDead.xyz) / uGotB.w - 0.3 * ltDr - 0.3 - 0.25 * ltCell) * uDeadK;\n' +
        '  float ltDg = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\n' +
        '  vec3 ltHusk = mix(vec3(ltDg), vec3(0.56, 0.53, 0.47), 0.45) * (0.74 + 0.16 * ltDr);\n' +
        // (bone is bleached instead, as dead coral is: chalk white, a little grey where it is blotched)
        '  vec3 ltCoral = vec3(0.95, 0.93, 0.88) * (0.88 + 0.1 * ltDr);\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(ltHusk, diffuseColor.rgb, 0.14), ltCoral, uDeadB), ltDead); }\n' +
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(mix(mix(roughnessFactor, 0.96, ltBleach), 0.05, max(ltGloss, ltClear)), 0.08, ltBoil), 0.93, ltDead);')
      // (glazed, it has a wet coat over it where it has a coat at all; bleached, whatever pearl was in it is gone)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' +
        '#ifdef USE_CLEARCOAT\nmaterial.clearcoat = max(material.clearcoat, ltGloss) * (1.0 - ltDead); material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.03, ltGloss);\n#endif\n' +
        '#ifdef USE_IRIDESCENCE\nmaterial.iridescence *= (1.0 - ltBleach) * (1.0 - ltDead);\n#endif')
      // (a blister stands up from the surface: it catches the light as a bead does)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' +
        'if (ltBoil > 0.0) { vec3 ltSx = dFdx(-vViewPosition), ltSy = dFdy(-vViewPosition);\n' +
        '  vec3 ltR1 = cross(ltSy, normal), ltR2 = cross(normal, ltSx); float ltDet = dot(ltSx, ltR1);\n' +
        '  float ltH = ltBoil * 0.05 * uGotB.w;\n' +
        '  normal = normalize(abs(ltDet) * normal - sign(ltDet) * (dFdx(ltH) * ltR1 + dFdy(ltH) * ltR2)); }')
      // fed, its colours deepen. Poisoned, they go out of it from where the poison came in: grey-green, in blotches, with a ragged edge
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        // (its colour wanders: in broad patches its depth of colour and its warmth, in smaller ones how light it is)
        'if (uVary > 0.0) { vec3 ltP = vLtObj * (2.4 / uGotB.w);\n' +
        '  float ltW1 = sin(ltP.x * 2.3 + 1.0) * sin(ltP.y * 2.9 + 2.0) * sin(ltP.z * 2.6) + 0.5 * sin(ltP.x * 5.3 + ltP.y * 3.1) * sin(ltP.z * 4.7 + 1.0);\n' +
        '  float ltW2 = sin(ltP.x * 9.1 + 2.0 * ltW1) * sin(ltP.y * 8.3 + 1.0) * sin(ltP.z * 8.7 + 3.0);\n' +
        '  float ltW0 = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\n' +
        '  diffuseColor.rgb = max(vec3(0.0), mix(vec3(ltW0), diffuseColor.rgb, 1.0 + uVary * (0.2 * ltW1 - 0.1)));\n' +
        '  diffuseColor.rgb *= (1.0 + uVary * (0.1 * ltW2 + 0.07 * ltW1)) * mix(vec3(1.0), vec3(1.05, 0.98, 0.9), uVary * (0.5 + 0.33 * ltW1)); }\n' +
        '{ float ltG = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\n' +
        '  diffuseColor.rgb = max(vec3(0.0), mix(vec3(ltG), diffuseColor.rgb, 1.0 + 0.45 * uVig));\n' +
        '  if (uAil.w > 0.0) {\n' +
        '    float ltR = sin(vLtObj.x * 23.0 + 1.0) * sin(vLtObj.y * 19.0 + 2.0) * sin(vLtObj.z * 21.0) + 0.5 * sin(vLtObj.x * 61.0) * sin(vLtObj.y * 57.0) * sin(vLtObj.z * 53.0);\n' +
        '    ltAil = smoothstep(uAil.w, uAil.w * 0.6, distance(vLtObj, uAil.xyz) + 0.11 * ltR) * uAilK;\n' +
        '    float ltB = smoothstep(0.25, 0.6, sin(vLtObj.x * 44.0 + 3.0 * ltR) * sin(vLtObj.y * 41.0) * sin(vLtObj.z * 47.0));\n' +
        '    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(ltG) * vec3(0.6, 0.66, 0.5), vec3(0.1, 0.13, 0.09), 0.25 + 0.6 * ltB), ltAil * 0.9); } }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
        'totalEmissiveRadiance += diffuseColor.rgb * (ltFlush * 0.16 + ltBeat * 0.09 * (1.0 - uBlack));\n' +
        // What it took shows in its light too. The edge of it, as it travels, gives a little light in any lamp, and so does a
        // blister. Where a charge came in, the body is lit in the giver's colour, in bands that run out from where it came.
        // And under black light all of it is seen outright: it glows in the other body's colour as far as that has gone
        // into it, most along whatever is marked on it, and brighter bands travel through it
        'if (ltGot + ltEdge + ltBoil + ltGlow > 0.0) { float ltGe = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  vec3 ltGc = uGotCol; float ltGl = min(ltGc.r, min(ltGc.g, ltGc.b)); ltGc = ltGc - ltGl * 0.75; ltGc /= max(0.25, max(ltGc.r, max(ltGc.g, ltGc.b)));\n' +
        '  float ltGd = distance(vLtObj, uGot.xyz) / uGotB.w;\n' +
        '  float ltRun = pow(0.5 + 0.5 * sin(ltGd * 13.0 - uLtTime * 2.4), 6.0);\n' +
        '  totalEmissiveRadiance += uGotCol * ltEdge * 0.34 * (1.0 - uBlack) + mix(vec3(1.0, 0.9, 0.7), uGotCol, 0.4) * ltBoil * 0.1;\n' +
        '  totalEmissiveRadiance += ltGc * ltGlow * (0.1 + 0.22 * pow(ltGe, 1.5) + 0.3 * min(1.0, ltMark) + 0.45 * ltRun) * (1.0 - 0.2 * uBlack);\n' +
        '  totalEmissiveRadiance += uBlack * ltGc * (ltGot * (0.05 + 0.2 * min(1.0, ltMark) + 0.16 * pow(ltGe, 1.5) + 0.18 * ltRun) + ltEdge * 0.3);\n' +
        '  totalEmissiveRadiance += uBlack * mix(vec3(0.75, 1.0, 0.3), ltGc, 0.35) * ltBoil * 0.7;\n' +
        // (and bleached bone, which has nothing left in it to answer the lamp, stands dark under it)
        '  totalEmissiveRadiance *= 1.0 - 0.8 * uBlack * ltBleach; }\n' +
        'if (uBlack > 0.0) { float ltE = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        // (its own colour, with the grey taken out of it: fluorescence is never dull)
        '  vec3 ltOwn = diffuseColor.rgb; float ltLow = min(ltOwn.r, min(ltOwn.g, ltOwn.b)); ltOwn = (ltOwn - ltLow * 0.7) * 1.9;\n' +
        '  vec3 ltCol = mix(vec3(0.3, 0.22, 1.0), ltOwn, uFl.x);\n' +
        '  totalEmissiveRadiance += uBlack * (ltCol * (uFl.y + uFl.z * pow(ltE, 1.5)) + mix(uMarkGlow, ltOwn * 1.6 + 0.12, uMarkOwn) * ltMark * uFl.w);\n' +
        // (and what has poisoned it shows up violet)
        '  totalEmissiveRadiance += uBlack * ltAil * vec3(0.55, 0.08, 0.85) * (0.25 + 0.6 * pow(ltE, 1.5)); }\n' +
        // (what is dead gives no light of its own, and hardly answers a black light)
        'totalEmissiveRadiance *= 1.0 - 0.85 * ltDead;')
      // whatever light it gives of its own goes out where it is poisoned, and is a little more where it is fed
      // Nacre. Thin layers, laid down one on another, send back one colour or another by how
      // steeply they are looked through: so the colour goes round the form as it turns, rose to
      // green to blue, always pale, and strongest where the surface turns away
      .replace('#include <opaque_fragment>', (placed ? SIGNAL_SHEEN : '') + 'if (uPearl > 0.0) {\n' +
        '  float ltF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  float ltT = ltF * 1.25 + 0.2 * sin(vLtObj.x * 3.1 + vLtObj.y * 2.3 + 1.0) * sin(vLtObj.z * 2.7 - vLtObj.y * 1.9) + 0.07 * sin(vLtObj.x * 11.0 + vLtObj.z * 9.0) * sin(vLtObj.y * 13.0);\n' +
        '  vec3 ltHue = 0.5 + 0.5 * cos(6.2832 * (ltT + vec3(0.02, 0.36, 0.68)));\n' +
        '  float ltK = uPearl * (0.3 + 0.7 * smoothstep(0.05, 0.75, ltF)) * (1.0 - ltDead);\n' +
        '  float ltL = dot(outgoingLight, vec3(0.3, 0.55, 0.15));\n' +
        '  outgoingLight = mix(outgoingLight, outgoingLight * mix(vec3(1.0), ltHue * 1.5, 0.62) + ltHue * ltL * 0.22 * ltF, ltK);\n' +
        '}\n' +
        // Light from behind comes through it. Two lamps stand behind whatever is looked at (see the stage), and what is thin
        // lets them through: so an edge that turns away is lit from within, in the thing's own colour deepened, and most
        // on the side the lamps are on. It is what a living thing looks like against the dark, and a drawing of one does not.
        'if (uThin > 0.0) { vec3 ltN2 = normalize(normal); float ltF2 = 1.0 - abs(dot(ltN2, normalize(vViewPosition)));\n' +
        '  float ltS1 = 0.5 + 0.5 * dot(ltN2, normalize(vec3(0.55, 0.4, -0.72))), ltS2 = 0.5 + 0.5 * dot(ltN2, normalize(vec3(-0.6, 0.55, -0.6)));\n' +
        '  vec3 ltC2 = diffuseColor.rgb; float ltLo2 = min(ltC2.r, min(ltC2.g, ltC2.b)); ltC2 = (ltC2 - ltLo2 * 0.3) * 1.2;\n' +
        '  outgoingLight += ltC2 * uThin * (1.0 - 0.9 * uBlack) * (0.03 + pow(ltF2, 2.4) * (0.06 + vec3(0.4, 0.46, 0.6) * ltS1 * ltS1 + vec3(0.52, 0.42, 0.3) * ltS2 * ltS2)); }\n' +
        'outgoingLight *= (1.0 - 0.5 * ltAil * (1.0 - uBlack)) * (1.0 + 0.18 * uVig);\n' +
        // (dead, it is dull all through: no light comes through it, and no highlight stands on it)
        // (bone is not dulled so: bleached, it stands as bright as chalk does)
        'if (ltDead > 0.0) { float ltDl = dot(outgoingLight, vec3(0.3, 0.55, 0.15));\n' +
        '  outgoingLight = mix(outgoingLight, mix(vec3(min(ltDl, 0.5)) * vec3(1.0, 0.97, 0.9), outgoingLight, 0.4) * 0.84, ltDead * (1.0 - uDeadB)); }\n#include <opaque_fragment>')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' +
        // (by the way the surface itself faces, not by what is drawn on it: a film has no grain)
        'if (uXray > 0.0) { float ltE = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));\n' +
        '  vec3 ltX = mix(diffuseColor.rgb, vec3(0.5, 0.74, 1.0), uXr.x) * (uXr.y + uXr.z * pow(ltE, uXr.w));\n' +
        '  gl_FragColor = mix(gl_FragColor, vec4(ltX, 1.0), uXray); }');
  });
  kept.set(mat, { transparent: mat.transparent, depthWrite: mat.depthWrite, blending: mat.blending, forceSinglePass: mat.forceSinglePass });
  mat.addEventListener('dispose', () => kept.delete(mat));
  if (LIGHT.mode === 'xray') dress(mat);
  return mat;
}

/**
 * Change how a material is drawn in the room's own light, once it already answers to the lights: a skeleton that is to be
 * seen through from now on, say. It is what the material goes back to when the X-ray is turned off.
 */
export function redress(mat: THREE.Material, to: Partial<Kept>) {
  const k = kept.get(mat);
  if (!k) return;
  Object.assign(k, to);
  dress(mat);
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
