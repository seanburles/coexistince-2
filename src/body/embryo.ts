// The skin a body is grown inside.
//
// A body does not arrive as a lattice. It arrives as a bead of soft skin, in the colour of what
// it will hold, which swells into the form its wall will have: unevenly, one side ahead of
// another, as a thing does that is being filled. Then its ribs rise under the skin, soft
// themselves and fat, in the order the lattice grows in. Where a rib has risen the skin draws
// back onto it: a hole opens at the middle of each gap between ribs and widens until there is
// skin only along the ribs, and then none. Last the ribs thin and harden into bone, and lose
// the skin's colour.
//
// The skin is a membrane, not a paint. As a bead it is dense and all colour. Swelling stretches
// it: it thins in patches, pales where it is thin, and can be seen into there, so that the far
// wall shows through the near one and what swells inside shows through both. It is not one
// colour over: it drifts toward a neighbour of its hue from place to place. Where a rib has
// risen under it, it gathers, and is dense again. Edge-on it is always solid, as a bubble is.
//
// The skeleton is drawn on it before there is one. Along every line a rib will rise on, the skin
// carries a pale vein, a little raised: faint on the bead, plain once it has swelled. Just before
// a rib comes up, its vein whitens and widens, so the rib is seen to come out of it; and the
// veins go the way the skeleton grows, the first of them first.
//
// The skin is one closed surface laid on the wall. Each point of it knows how far it is from the
// nearest rib, and when that rib grows; so it opens exactly where the lattice is open.

import * as THREE from 'three';
import { LIGHT, lit, patch } from './light';
import { normalsInto } from './normals';

/** how far a point in the direction `d` has swelled, when the whole is `s` of the way there: some sides lead and some follow */
export const SWELL = /* glsl */ `
float bnSwell(vec3 d, float s, float ph) {
  float n = 0.5 + 0.3 * sin(d.x * 2.6 + ph) + 0.2 * sin(d.y * 3.1 - ph * 1.3 + d.z * 2.0);
  float u = clamp(s * 1.4 - 0.4 * n, 0.0, 1.0);
  return mix(0.05, 1.0, 1.0 - (1.0 - u) * (1.0 - u));
}`;

/** what the skeleton's own material shares with its skin: how far grown, how far swelled, and where its middle is */
export interface Growing {
  grow: { value: number };
  /** x how far swelled (0..1), y how much it quivers, z how much fatter a soft rib is than a hard one */
  soft: { value: THREE.Vector4 };
  /** its middle, and in w a number of its own, so no two swell alike */
  mid: { value: THREE.Vector4 };
  colour: { value: THREE.Color };
}

export interface Embryo { mesh: THREE.Mesh; dispose(): void }

/** a ball of triangles, each split in four `levels` times over, with every point shared by the triangles that meet at it */
export function ball(levels: number) {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1].map((x) => x / Math.hypot(1, t));
  let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let l = 0; l < levels; l++) {
    const mid = new Map<number, number>(), next: number[] = [];
    const m = (a: number, b: number) => {
      const k = a < b ? a * 1e6 + b : b * 1e6 + a;
      let i = mid.get(k);
      if (i === undefined) {
        i = v.length / 3;
        const x = v[a * 3] + v[b * 3], y = v[a * 3 + 1] + v[b * 3 + 1], z = v[a * 3 + 2] + v[b * 3 + 2], len = Math.hypot(x, y, z);
        v.push(x / len, y / len, z / len);
        mid.set(k, i);
      }
      return i;
    };
    for (let i = 0; i < f.length; i += 3) {
      const a = f[i], b = f[i + 1], c = f[i + 2], ab = m(a, b), bc = m(b, c), ca = m(c, a);
      next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    f = next;
  }
  return { points: new Float32Array(v), faces: new Uint32Array(f) };
}

/**
 * The skin over a skeleton. `place` puts a direction on the wall; `bone` is the skeleton grown
 * on that wall. `detail` is how many times over the skin's triangles are split (the holes that open in it are no finer).
 */
export function growEmbryo(place: (d: THREE.Vector3, s: number, lift: number, out: THREE.Vector3) => THREE.Vector3, bone: THREE.BufferGeometry, g: Growing, detail: number): Embryo {
  const round = ball(detail), geo = new THREE.BufferGeometry();
  const pos = round.points, n = pos.length / 3;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
  geo.setIndex(new THREE.BufferAttribute(round.faces, 1));
  const mid = g.mid.value, d = new THREE.Vector3(), p = new THREE.Vector3();
  // (a little under the wall, so that a rib's middle line lies on it and not in it)
  const UNDER = 0.985;
  for (let i = 0; i < n; i++) {
    place(d.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).normalize(), 1, 0, p);
    pos[i * 3] = mid.x + (p.x - mid.x) * UNDER; pos[i * 3 + 1] = mid.y + (p.y - mid.y) * UNDER; pos[i * 3 + 2] = mid.z + (p.z - mid.z) * UNDER;
  }
  const nor = geo.getAttribute('normal').array as Float32Array;
  normalsInto(pos, geo.getIndex()!.array, nor);
  geo.computeBoundingSphere();

  // the ribs, sorted into boxes, so the nearest to any point is found without looking at them all
  const bp = bone.getAttribute('position').array as Float32Array, born = bone.getAttribute('aBorn').array as Float32Array, bn = bp.length / 3;
  bone.computeBoundingBox();
  const box = bone.boundingBox!, span = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
  const G = 28, cell = span / G + 1e-6, W = G + 3;
  const at = (x: number, lo: number) => Math.min(W - 1, Math.max(0, Math.floor((x - lo) / cell) + 1));
  const key = (i: number) => at(bp[i * 3], box.min.x) + W * (at(bp[i * 3 + 1], box.min.y) + W * at(bp[i * 3 + 2], box.min.z));
  const start = new Uint32Array(W * W * W + 1);
  // (every other point of the skeleton is enough to say where a rib is)
  const STEP = bn > 60000 ? 2 : 1;
  for (let i = 0; i < bn; i += STEP) start[key(i) + 1]++;
  for (let c = 0; c < W * W * W; c++) start[c + 1] += start[c];
  const fill = start.slice(0, -1), items = new Uint32Array(start[W * W * W]);
  for (let i = 0; i < bn; i += STEP) items[fill[key(i)]++] = i;

  const gap = new Float32Array(n), when = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const cx = at(x, box.min.x), cy = at(y, box.min.y), cz = at(z, box.min.z);
    let best = Infinity, who = -1;
    for (let ring = 1; ring <= 4 && who < 0; ring++) {
      for (let k = Math.max(0, cz - ring); k <= Math.min(W - 1, cz + ring); k++) for (let j = Math.max(0, cy - ring); j <= Math.min(W - 1, cy + ring); j++) for (let h = Math.max(0, cx - ring); h <= Math.min(W - 1, cx + ring); h++) {
        const c = h + W * (j + W * k);
        for (let q = start[c]; q < start[c + 1]; q++) {
          const v = items[q], dd = (bp[v * 3] - x) ** 2 + (bp[v * 3 + 1] - y) ** 2 + (bp[v * 3 + 2] - z) ** 2;
          if (dd < best) { best = dd; who = v; }
        }
      }
    }
    gap[i] = who < 0 ? 4 * cell : Math.sqrt(best);
    // (where there is no rib near, as at an open end, the skin opens with the first of them)
    when[i] = who < 0 ? 0 : born[who];
  }
  // how far from a rib the middle of a wide gap is: every gap is measured against that
  const sorted = Float32Array.from(gap).sort(), wide = sorted[Math.floor(n * 0.92)] || 1;
  for (let i = 0; i < n; i++) gap[i] = Math.min(1, gap[i] / wide);
  // (a wall of plates or scales is rib nearly all over: its veins are let be fainter, or the skin would be all vein)
  let lined = 0;
  for (let i = 0; i < n; i++) if (gap[i] < 0.25) lined++;
  const vein = { value: Math.min(1, Math.max(0.35, 0.3 / Math.max(0.01, lined / n))) };
  geo.setAttribute('aGap', new THREE.BufferAttribute(gap, 1));
  geo.setAttribute('aBorn', new THREE.BufferAttribute(when, 1));

  const colour = g.colour.value;
  // (its colour is given to it point by point, below: the material itself is white)
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.9, sheenColor: colour.clone().lerp(new THREE.Color(0xffffff), 0.6),
    emissive: colour.clone().multiplyScalar(0.06), side: THREE.DoubleSide, envMapIntensity: 1.3, transparent: true,
  });
  mat.userData.pearl = 0.35;
  // the neighbour of its hue that it drifts toward: a little warmer, a little lighter
  const other = { value: colour.clone().offsetHSL(0.065, -0.04, 0.1) };
  const u = { uGrow: g.grow, uSoft: g.soft, uMid: g.mid, uEmTime: LIGHT.uTime, uEmCol: g.colour, uEmCol2: other, uEmVein: vein };
  patch(mat, 'embryo', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGap;\nattribute float aBorn;\nuniform float uGrow;\nuniform vec4 uSoft;\nuniform vec4 uMid;\nuniform float uEmTime;\nvarying float vGap;\nvarying float vOpen;\nvarying float vRisen;\nvarying float vSoon;\nvarying vec3 vEmP;' + SWELL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGap = aGap;\nvEmP = position;\nvOpen = smoothstep(aBorn + 0.2, aBorn + 0.62, uGrow);\nvRisen = smoothstep(aBorn - 0.05, aBorn + 0.35, uGrow);\nvSoon = smoothstep(aBorn - 0.5, aBorn - 0.02, uGrow);\n' +
        '{ vec3 emQ = transformed - uMid.xyz;\n' +
        '  transformed = uMid.xyz + emQ * bnSwell(normalize(emQ), uSoft.x, uMid.w);\n' +
        // (a vein stands a little proud of the skin, and prouder as its rib comes)
        '  transformed += normal * uSoft.y * 2.2 * (1.0 - smoothstep(0.0, 0.3, aGap)) * smoothstep(0.2, 0.9, uSoft.x) * (0.4 + 0.6 * vSoon);\n' +
        // (soft, it is never quite still)
        '  transformed += normal * uSoft.y * sin(uEmTime * 1.6 + position.x * 9.0 + position.y * 7.0 + position.z * 8.0); }');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uEmCol;\nuniform vec3 uEmCol2;\nuniform vec4 uSoft;\nuniform vec4 uMid;\nuniform float uEmVein;\nvarying float vGap;\nvarying float vOpen;\nvarying float vRisen;\nvarying float vSoon;\nvarying vec3 vEmP;\n' +
        'float emHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' +
        'float emNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);\n' +
        '  return mix(mix(mix(emHash(i), emHash(i + vec3(1,0,0)), f.x), mix(emHash(i + vec3(0,1,0)), emHash(i + vec3(1,1,0)), f.x), f.y),\n' +
        '             mix(mix(emHash(i + vec3(0,0,1)), emHash(i + vec3(1,0,1)), f.x), mix(emHash(i + vec3(0,1,1)), emHash(i + vec3(1,1,1)), f.x), f.y), f.z); }\n' +
        '/* how thin it is stretched here, 0 to 1; and how far this is its torn edge */\nfloat emThin = 0.0;\nfloat emTorn = 0.0;\nfloat emWeb = 0.0;\nfloat emVein = 0.0;')
      // it is there only as near a rib as it has not yet drawn back to
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat emEdge = (1.0 - vOpen) * 1.03;\nif (vGap > emEdge || vOpen > 0.995) discard;')
      // its colour: dense and whole as a bead; stretched thin and pale in patches as it swells; gathered and deep again along a risen rib
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        '{ float emA = emNoise(vEmP * 1.9 + uMid.w), emB = emNoise(vEmP * 5.3 + 7.0 - uMid.w);\n' +
        '  float emNear = (1.0 - smoothstep(0.0, 0.55, vGap)) * vRisen;\n' +
        '  emThin = clamp((0.12 + 0.88 * uSoft.x) * (0.25 + 1.1 * smoothstep(0.22, 0.8, emA)) * (1.0 - 0.75 * emNear), 0.0, 1.0);\n' +
        // (a fine web runs through it, as through any membrane: paler than the rest, and never thin)
        '  float emW = emNoise(vEmP * 8.5 + 3.0 + uMid.w); emWeb = pow(1.0 - abs(2.0 * emW - 1.0), 7.0) * (0.35 + 0.65 * uSoft.x);\n' +
        // (and the veins its ribs will rise from: fine and pale at first, white and as wide as the rib when that is about to come)
        '  float emWide = mix(0.24, 0.38, vSoon);\n' +
        '  emVein = (1.0 - smoothstep(emWide * 0.45, emWide, vGap)) * smoothstep(0.05, 0.5, uSoft.x) * mix(0.85 * uEmVein, 1.0, vSoon);\n' +
        '  vec3 emC = mix(uEmCol, uEmCol2, smoothstep(0.3, 0.72, 0.6 * emA + 0.4 * emB));\n' +
        '  emC = mix(emC, vec3(1.0, 0.96, 0.94), max(max(0.55 * emThin, 0.3 * emWeb), 0.9 * emVein));\n' +
        // (its far wall, seen through the near one, is the deeper)
        '  diffuseColor.rgb *= gl_FrontFacing ? emC : emC * emC * 0.8; }')
      // (and its torn edge is wet, and holds the light)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nemTorn = smoothstep(emEdge - 0.16, emEdge, vGap) * step(0.002, vOpen);\ntotalEmissiveRadiance += uEmCol * 0.9 * emTorn;')
      // seen into where it is thin and faces the eye; solid edge-on, at its torn edge, and wherever it holds a light
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' +
        '{ float emF = abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  float emAl = max(max(mix(0.97, 0.15, emThin), 0.45 * emWeb), 0.92 * emVein);\n' +
        '  emAl = mix(emAl, 1.0, pow(1.0 - emF, 2.2) * 0.85);\n' +
        '  emAl = max(max(emAl, emTorn), smoothstep(0.6, 1.0, dot(gl_FragColor.rgb, vec3(0.3, 0.6, 0.1))));\n' +
        '  gl_FragColor.a *= mix(emAl, 1.0, uXray); }');
  });
  lit(mat, 'flesh');
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  // (drawn after whatever is inside it, so that shows through; and before a clear skeleton, which is drawn last of all)
  mesh.renderOrder = 5;
  return { mesh, dispose() { geo.dispose(); mat.dispose(); } };
}
