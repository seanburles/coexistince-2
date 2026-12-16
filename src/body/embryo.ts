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
  geo.setAttribute('aGap', new THREE.BufferAttribute(gap, 1));
  geo.setAttribute('aBorn', new THREE.BufferAttribute(when, 1));

  const colour = g.colour.value;
  const mat = new THREE.MeshPhysicalMaterial({
    color: colour, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.9, sheenColor: colour.clone().lerp(new THREE.Color(0xffffff), 0.6),
    emissive: colour.clone().multiplyScalar(0.2), side: THREE.DoubleSide, envMapIntensity: 1.3,
  });
  mat.userData.pearl = 0.35;
  const u = { uGrow: g.grow, uSoft: g.soft, uMid: g.mid, uEmTime: LIGHT.uTime, uEmCol: g.colour };
  patch(mat, 'embryo', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGap;\nattribute float aBorn;\nuniform float uGrow;\nuniform vec4 uSoft;\nuniform vec4 uMid;\nuniform float uEmTime;\nvarying float vGap;\nvarying float vOpen;' + SWELL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGap = aGap;\nvOpen = smoothstep(aBorn + 0.2, aBorn + 0.62, uGrow);\n' +
        '{ vec3 emQ = transformed - uMid.xyz;\n' +
        '  transformed = uMid.xyz + emQ * bnSwell(normalize(emQ), uSoft.x, uMid.w);\n' +
        // (soft, it is never quite still)
        '  transformed += normal * uSoft.y * sin(uEmTime * 1.6 + position.x * 9.0 + position.y * 7.0 + position.z * 8.0); }');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uEmCol;\nvarying float vGap;\nvarying float vOpen;')
      // it is there only as near a rib as it has not yet drawn back to
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat emEdge = (1.0 - vOpen) * 1.03;\nif (vGap > emEdge || vOpen > 0.995) discard;')
      // (and its torn edge is wet, and holds the light)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uEmCol * 0.9 * smoothstep(emEdge - 0.16, emEdge, vGap) * step(0.002, vOpen);');
  });
  lit(mat, 'flesh');
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, dispose() { geo.dispose(); mat.dispose(); } };
}
