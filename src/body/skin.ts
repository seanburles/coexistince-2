// Skins: what living tissue is made of, drawn and not modelled.
//
// A body of one flat colour and one even shine reads as plastic. Tissue is never even: it is
// built of cells with darker nuclei, it is mottled and veined, it has grain, and specks are
// adrift in it. All of it is worked out for each pixel from where that pixel sat on the body
// when the body was at rest, so it costs no triangles, needs no pictures, and stays on the
// tissue as the tissue moves. They are the first project's skins, cut down to what these
// four kinds of inner body need, with two of their own (ringed spots, and bands).

import * as THREE from 'three';
import { LIGHT, patch } from './light';

export interface Skin {
  label: string;
  /** cells to a length of the body (0 for none), and how dark the nucleus in each */
  cells: number; nucleus: number;
  /** patches of the second colour */
  mottle: number;
  /** branching vessels, and how tightly they branch */
  vein: number; veinScale: number;
  /** specks adrift under the surface, and how fast everything in it streams */
  specks: number; flow: number;
  /** grain running the length of the body, as in muscle or a stem */
  fibre: number;
  /** cell walls drawn as a pale raised net, the cells between left clear */
  wall: number;
  /** fine wrinkling */
  wrinkle: number;
  /** the colours of oil on water, as a wet membrane has */
  film: number;
  /** slow bands of light passing along it */
  pulse: number;
  /** ringed spots, as on a sea slug; and bands across it */
  spot: number; band: number;
  /** how far all of this stands up from the surface, and how unevenly it shines */
  bump: number; rough: number;
}

const S = (label: string, p: Partial<Skin>): Skin => ({ label, cells: 0, nucleus: 0, mottle: 0.4, vein: 0, veinScale: 0.5, specks: 0, flow: 0, fibre: 0, wall: 0, wrinkle: 0.2, film: 0, pulse: 0, spot: 0, band: 0, bump: 1, rough: 0.3, ...p });

export const SKINS = {
  /** one colour and one shine: what every body was before it had a skin */
  plain: S('Plain', { mottle: 0, wrinkle: 0, rough: 0, bump: 0 }),
  /** single cells packed into a film, each with its nucleus */
  cells: S('Packed cells', { cells: 1, nucleus: 0.7, mottle: 0.55, wrinkle: 0.3, rough: 0.5 }),
  /** striated and veined, and wet */
  muscle: S('Muscle', { fibre: 1, vein: 0.6, veinScale: 0.34, mottle: 0.45, wrinkle: 0.35 }),
  /** smooth, with vessels standing on it that carry light */
  veined: S('Veined', { vein: 1, veinScale: 0.3, mottle: 0.55, pulse: 0.6, wrinkle: 0.4 }),
  /** clear protoplasm: large cells, specks adrift, slow streaming */
  jelly: S('Jelly', { cells: 0.36, nucleus: 0.4, specks: 0.9, flow: 0.7, film: 0.55, mottle: 0.35, wrinkle: 0.1, rough: 0.2, bump: 0.5 }),
  /** a clear membrane of large cells: what is seen is the net of their walls */
  network: S('Net of walls', { cells: 0.46, wall: 1, specks: 0.4, flow: 0.4, film: 0.4, mottle: 0.3, wrinkle: 0.1 }),
  /** ringed spots on a quiet ground */
  spotted: S('Ringed spots', { spot: 1, mottle: 0.35, specks: 0.3, wrinkle: 0.2, bump: 0.6 }),
  /** bands across the body, with a little grain */
  banded: S('Banded', { band: 1, mottle: 0.3, fibre: 0.35, wrinkle: 0.25 }),
} satisfies Record<string, Skin>;
export type SkinName = keyof typeof SKINS;

/** how many lengths of pattern to a length of the body */
const SCALE = 12;

const GLSL = /* glsl */ `
uniform vec4 uSkA; // cells, nucleus, mottle, vein
uniform vec4 uSkB; // vein scale, specks, flow, fibre
uniform vec4 uSkC; // walls, wrinkle, pulse, bump
uniform vec4 uSkD; // spots, bands, uneven shine, -
uniform vec3 uSk2, uSkV, uSkP; // its second colour, the colour of its vessels, its pale
uniform float uTime;
varying vec3 vRest;
float skH = 0.0, skR = 0.0;
float skHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 skHash3(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
float skNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(skHash(i), skHash(i + vec3(1,0,0)), f.x), mix(skHash(i + vec3(0,1,0)), skHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(skHash(i + vec3(0,0,1)), skHash(i + vec3(1,0,1)), f.x), mix(skHash(i + vec3(0,1,1)), skHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
/* distance to the nearest cell centre, to the next nearest, and a number that names the cell */
vec3 skCells(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) {
    vec3 g = vec3(float(a), float(b), float(c));
    vec3 o = skHash3(i + g);
    vec3 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = o.x; } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2), id);
}
vec3 skin(vec3 col) {
  vec3 P = vRest;
  vec3 flow = uTime * uSkB.z * vec3(0.11, 0.07, -0.09);
  // everything is laid over a slow warp, so nothing lines up with anything
  vec3 Pw = P + (skNoise(P * 0.33 + flow) - 0.5) * 1.8;
  float m1 = skNoise(Pw * 0.42 + 3.1), m2 = skNoise(Pw * 1.25 - flow * 2.0 + 11.7);
  float mot = m1 * 0.65 + m2 * 0.35;
  col = mix(col, uSk2, smoothstep(0.4, 0.74, mot) * uSkA.z * 0.8);
  col *= mix(1.0 - 0.22 * uSkA.z, 1.0 + 0.16 * uSkA.z, m2);
  if (uSkA.x > 0.0) {
    vec3 c = skCells(Pw * uSkA.x);
    float gap = c.y - c.x;
    skH += (1.0 - smoothstep(0.0, 0.75, c.x)) * 0.5;
    // dark in the creases between cells, each cell its own shade, a darker nucleus in each
    col *= 1.0 - 0.32 * (1.0 - smoothstep(0.0, 0.1, gap)) * (1.0 - uSkC.x);
    col *= 0.88 + 0.24 * c.z;
    float nuc = (1.0 - smoothstep(0.1, 0.24, c.x)) * uSkA.y;
    col = mix(col, col * 0.42 + uSk2 * 0.12, nuc);
    ltMark = max(ltMark, nuc * 0.7);
    // or the walls themselves, pale and raised
    float wl = (1.0 - smoothstep(0.02, 0.1, gap)) * uSkC.x;
    col = mix(col, uSkP, wl * 0.8);
    skH += wl * 0.5;
    ltMark = max(ltMark, wl);
    skR += (c.z - 0.5) * 0.25;
    ltCell = c.z;
  }
  if (uSkD.x > 0.0) {
    // spots: not in every cell, each its own size, each with a pale ring
    vec3 c = skCells(Pw * 0.5 + 7.7);
    float on = step(0.4, c.z), r = c.x / (0.2 + 0.2 * fract(c.z * 7.3));
    ltCell = max(ltCell, c.z * on);
    float disc = (1.0 - smoothstep(0.8, 1.0, r)) * on, ring = (smoothstep(0.8, 1.0, r) - smoothstep(1.3, 1.55, r)) * on;
    col = mix(col, uSk2, disc * uSkD.x);
    col = mix(col, uSkP, ring * uSkD.x * 0.9);
    skH += disc * 0.35;
    ltMark = max(ltMark, max(disc * 0.5, ring) * uSkD.x);
  }
  if (uSkD.y > 0.0) {
    float band = smoothstep(0.26, 0.36, abs(fract(P.y * 0.5 + (m1 - 0.5) * 2.4) - 0.5));
    col = mix(col, uSk2, band * uSkD.y * 0.85);
    ltMark = max(ltMark, band * uSkD.y * 0.6);
  }
  if (uSkA.w > 0.0) {
    // vessels: the walls between large uneven cells, a trunk and its branches, each thinning out and failing in places
    vec3 q = Pw * uSkB.x;
    vec3 c1 = skCells(q * 0.5 + 1.7), c2 = skCells(q * 1.3 + 8.3);
    float thick = 0.5 + 0.5 * skNoise(q * 0.6 + 2.0);
    float trunk = (1.0 - smoothstep(0.012 + 0.03 * thick, 0.045 + 0.05 * thick, c1.y - c1.x)) * smoothstep(0.2, 0.45, skNoise(q * 0.35 + 6.0));
    float twig = (1.0 - smoothstep(0.015, 0.07, c2.y - c2.x)) * smoothstep(0.42, 0.62, skNoise(q * 0.5 + 12.0)) * 0.7;
    float vein = max(trunk, twig) * uSkA.w;
    col = mix(col, uSkV, vein * 0.8);
    skH += vein * 0.7;
    ltMark = max(ltMark, vein);
  }
  if (uSkB.w > 0.0) {
    float f = skNoise(vec3(Pw.x * 2.0, Pw.y * 0.16, Pw.z * 2.0)) * 0.75 + skNoise(vec3(Pw.x * 4.2, Pw.y * 0.3, Pw.z * 4.2) + 9.0) * 0.25;
    f = smoothstep(0.28, 0.72, f);
    col *= mix(1.0, 0.6 + 0.62 * f, uSkB.w);
    skH += (f - 0.5) * 0.35 * uSkB.w;
  }
  if (uSkB.y > 0.0) {
    vec3 c = skCells(Pw * 2.4 + flow * 6.0 + 3.3);
    float speck = (1.0 - smoothstep(0.06, 0.17, c.x)) * step(0.55, c.z) * uSkB.y;
    col = mix(col, uSkP, speck * 0.75);
    ltMark = max(ltMark, speck);
  }
  skH += ((skNoise(P * 2.6) - 0.5) * 0.4 + (skNoise(P * 6.0) - 0.5) * 0.18) * uSkC.y;
  skR += (m2 - 0.5) * uSkD.z;
  return col;
}`;

export interface Colours {
  /** the colour it is patched, spotted or banded with; the colour of its vessels; and its pale, for walls, rings and specks */
  second: THREE.ColorRepresentation;
  vein: THREE.ColorRepresentation;
  pale: THREE.ColorRepresentation;
}

/** What a tissue is given to wear: a skin, its colours, and the colour its marks glow under black light. */
export interface Dress extends Colours { skin: SkinName; glow?: THREE.ColorRepresentation }

/**
 * Give a tissue's material a skin. Its geometry must carry `aRest` (see `atRest`). Call it
 * before `lit`, which reads what the skin marks.
 */
export function skinned<M extends THREE.MeshPhysicalMaterial>(mat: M, name: SkinName, colours: Colours): M {
  const s: Skin = SKINS[name];
  const u = {
    uSkA: { value: new THREE.Vector4(s.cells, s.nucleus, s.mottle, s.vein) },
    uSkB: { value: new THREE.Vector4(s.veinScale, s.specks, s.flow, s.fibre) },
    uSkC: { value: new THREE.Vector4(s.wall, s.wrinkle, s.pulse, s.bump * 0.02) },
    uSkD: { value: new THREE.Vector4(s.spot, s.band, s.rough, 0) },
    uSk2: { value: new THREE.Color(colours.second) }, uSkV: { value: new THREE.Color(colours.vein) }, uSkP: { value: new THREE.Color(colours.pale) },
    uTime: LIGHT.uTime,
  };
  if (s.film > 0) { mat.iridescence = Math.max(mat.iridescence, s.film * 0.85); mat.iridescenceIOR = 1.32; }
  patch(mat, 'skin', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aRest;\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = aRest * ${SCALE.toFixed(1)};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = skin(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + skR, 0.05, 1.0);')
      // what the skin draws stands up from the surface (its height measured a pixel to either side)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' +
        '{ vec2 dH = vec2(dFdx(skH), dFdy(skH)) * uSkC.w;\n' +
        '  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);\n' +
        '  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);\n' +
        '  float det = dot(sx, r1) * faceDirection;\n' +
        '  normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }')
      // slow bands of light pass along it
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
        'if (uSkC.z > 0.0) totalEmissiveRadiance += diffuseColor.rgb * uSkC.z * 0.5 * pow(0.5 + 0.5 * sin(vRest.y * 0.45 - uTime * 1.2 + skNoise(vRest * 0.2) * 4.0), 6.0);');
  });
  return mat;
}

/** Note where each point of a tissue is while it is at rest: its skin is drawn from that, and so moves with it. */
export function atRest(geo: THREE.BufferGeometry, from: ArrayLike<number> = geo.getAttribute('position').array) {
  geo.setAttribute('aRest', new THREE.BufferAttribute(Float32Array.from(from), 3));
}
