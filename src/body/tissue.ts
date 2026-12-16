// The inner body: one soft, continuous skin behind the wall.
//
// It knows the wall it lives behind. Every point of it knows which opening it lies under,
// how far it is from that opening's rim, and which way the rim is. At rest it lies back
// inside. As a chamber fills, the skin there rises to the underside of the wall, is held
// where there are ribs, and comes out through the openings as rounded caps, each pinched
// at its rim and wider above it. The ribs never move.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { former, type Recipe, type Wall } from './shell';
import { noise3, rng } from './rng';
import { lit, patch } from './light';
import { atRest, skinned, type Dress } from './skin';
import { normalsInto } from './normals';

export interface Chamber {
  /** the direction of the port it is anchored to */
  dir: THREE.Vector3;
  /** how full: 0 lying back, 1 fully out; it may pass either a little */
  fill: number;
  vel: number;
  /** how much it takes to fill it, and how quickly it answers */
  size: number;
  pace: number;
}

export interface Tissue {
  mesh: THREE.Mesh;
  chambers: Chamber[];
  /** what the source is giving the whole body, 0 to 1 */
  pressure: number;
  /** load it: the leading chamber takes the pressure first, and the next only what is left.
   *  The lead passes to the next chamber each time, unless one is named. */
  press(amount?: number, at?: number): void;
  /** kept loaded at least this much for as long as it is set: a lobe held out to another body */
  hold: number;
  /** how much of another body's pearl gel it has taken in, 0 to 1; it shows as pale veins */
  pearl: number;
  /** where the top of a chamber's cap is just now, in the body's own space */
  apex(k: number, out: THREE.Vector3): THREE.Vector3;
  /** the skin as it is just now, for smaller things to ride on */
  skin: Skin;
  /** points of the skin that keep away from the ports: in the creases between bladders, or on their crowns */
  spots(where: 'creases' | 'crowns', count: number, seed: number, apart: number): number[];
  step(dt: number, secs: number): void;
  dispose(): void;
}

/** A moving surface: where each of its points is, and which way each faces. */
export interface Skin { pos: Float32Array; normals(): Float32Array }

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const DEEP = new THREE.Color(0x5e150f), OUT = new THREE.Color(0xf0875a), PEARL = new THREE.Color(0xc9dbe0);

/** The colours bladders are given when none are asked for: the ones at the ports first, then the ones between. */
const TINTS = [0xc8553a, 0xd9963a, 0x7c3f72, 0xb44a63];

export function growTissue(R: Recipe, wall: Wall, tints: number[] = TINTS, dress?: Dress): Tissue {
  const base = new THREE.IcosahedronGeometry(1, 56);
  base.deleteAttribute('uv');
  base.deleteAttribute('normal');
  const geo = mergeVertices(base, 1e-5);
  base.dispose();
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const pos = posAttr.array as Float32Array;
  const n = pos.length / 3;
  const dirs = pos.slice();
  const form = former(R.form, R.seed);

  const S = wall.sites.length;
  const site = new Float32Array(S * 3);
  wall.sites.forEach((p, i) => { site[i * 3] = p.x; site[i * 3 + 1] = p.y; site[i * 3 + 2] = p.z; });

  // the middle of each opening (a port is several cells joined, and has one middle)
  const mid = new Float32Array(S * 3);
  wall.sites.forEach((p, i) => { const g = wall.group[i]; mid[g * 3] += p.x; mid[g * 3 + 1] += p.y; mid[g * 3 + 2] += p.z; });
  for (let g = 0; g < S; g++) {
    const l = Math.hypot(mid[g * 3], mid[g * 3 + 1], mid[g * 3 + 2]) || 1;
    mid[g * 3] /= l; mid[g * 3 + 1] /= l; mid[g * 3 + 2] /= l;
  }

  // what each point lies under: which opening, how far from its rim, and which way is out from its middle
  const under = new Int32Array(n), edge = new Float32Array(n), tan = new Float32Array(n * 3), wallR = new Float32Array(n);
  const widest = new Float32Array(S);
  const d = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    let best = -2, bi = 0;
    for (let j = 0; j < S; j++) {
      const c = x * site[j * 3] + y * site[j * 3 + 1] + z * site[j * 3 + 2];
      if (c > best) { best = c; bi = j; }
    }
    const g = wall.group[bi];
    let other = -2;
    for (let j = 0; j < S; j++) {
      if (wall.group[j] === g) continue;
      const c = x * site[j * 3] + y * site[j * 3 + 1] + z * site[j * 3 + 2];
      if (c > other) other = c;
    }
    under[v] = g;
    edge[v] = other > -2 ? (Math.acos(Math.min(1, other)) - Math.acos(Math.min(1, best))) / 2 : 1;
    if (edge[v] > widest[g]) widest[g] = edge[v];
    const mx = mid[g * 3], my = mid[g * 3 + 1], mz = mid[g * 3 + 2], md = x * mx + y * my + z * mz;
    let tx = x - mx * md, ty = y - my * md, tz = z - mz * md;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    tan[v * 3] = tx; tan[v * 3 + 1] = ty; tan[v * 3 + 2] = tz;
    wallR[v] = form.radius(d.set(x, y, z));
  }

  // the chambers: one to a port. A shell with no ports gives up its widest openings.
  const middle = (g: number) => {
    const m = new THREE.Vector3();
    wall.sites.forEach((p, i) => { if (wall.group[i] === g) m.add(p); });
    return m.normalize();
  };
  let ports: number[] = wall.ports.map((c) => wall.group[c]);
  if (ports.length === 0) {
    const byWidth = [...new Set(wall.group)].sort((a, b) => widest[b] - widest[a]);
    const taken: THREE.Vector3[] = [];
    for (const g of byWidth) {
      const m = middle(g);
      if (taken.some((t) => t.angleTo(m) < 1.1)) continue;
      taken.push(m);
      ports.push(g);
      if (taken.length === 3) break;
    }
  }
  ports = [...new Set(ports)];
  const chambers: Chamber[] = ports.map((g, k) => ({ dir: middle(g), fill: 0, vel: 0, size: 0.55, pace: 2.5 + 0.45 * k }));
  const K = chambers.length;

  // Lying back it is not a ball: it is several bladders pressed together round a darker middle,
  // one behind each port and a few more between, with creases where they meet.
  const rand = rng(R.seed + 77);
  const sacs: THREE.Vector3[] = chambers.map((c) => c.dir.clone());
  for (let tries = 0; sacs.length < K + 7 && tries < 400; tries++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    const p = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c);
    if (sacs.every((q) => q.angleTo(p) > 0.75)) sacs.push(p);
  }
  const sac = new Float32Array(n), own = new Int16Array(n);
  for (let v = 0; v < n; v++) {
    let a1 = 9, a2 = 9;
    sacs.forEach((q, i) => {
      const a = Math.acos(Math.min(1, dirs[v * 3] * q.x + dirs[v * 3 + 1] * q.y + dirs[v * 3 + 2] * q.z));
      if (a < a1) { a2 = a1; a1 = a; own[v] = i; } else if (a < a2) a2 = a;
    });
    const t = Math.min(1, (a2 - a1) / 2 / 0.3);
    sac[v] = 1 - (1 - t) * (1 - t);
  }

  // how much of each chamber's filling reaches each point, and how far a point can be pushed out
  const share = new Float32Array(n * K), rest = new Float32Array(n), dome = new Float32Array(n), cap = new Float32Array(n), lean = new Float32Array(n);
  const lying = R.inner > 0 ? R.inner - 0.12 : 0.66;
  const margin = R.rib * Math.sqrt(R.flat) * 1.6 + 0.006;
  const underside = 1 - (R.rib / Math.sqrt(R.flat)) * 1.5 - 0.012;
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    let most = 0;
    for (let k = 0; k < K; k++) {
      const c = chambers[k].dir;
      const near = Math.max(0, 1 - Math.acos(Math.min(1, x * c.x + y * c.y + z * c.z)) / 1.05);
      const w = under[v] === ports[k] ? 1 : 0.6 * near * near * (3 - 2 * near);
      share[v * K + k] = w;
      if (w > most) most = w;
    }
    rest[v] = lying * (0.8 + 0.24 * sac[v] + 0.05 * noise3(x * 2.4 + 5, y * 2.4 + 5, z * 2.4 + 5, R.seed + 9)) + 0.05 * most;
    const wide = widest[under[v]];
    const t = wide > margin ? Math.min(1, Math.max(0, (edge[v] - margin) / (wide - margin))) : 0;
    cap[v] = Math.sqrt(1 - (1 - t) * (1 - t));
    dome[v] = Math.min(wide, 0.36) * cap[v] * (ports.includes(under[v]) ? 1.05 : 0.85);
    lean[v] = dome[v] * (1 - t);
  }

  const colour = new Float32Array(n * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  // (which way it faces is worked out each frame from where it is: see normals.ts)
  const normal = new Float32Array(n * 3), faces = geo.getIndex()!.array;
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));

  // each bladder has a colour of its own, deepest in the creases where it meets its neighbours.
  // The ones behind ports take the first colour; the ones between take the others in turn.
  const shades = (tints.length > 0 ? tints : TINTS).map((h) => new THREE.Color(h));
  const lain = new Float32Array(n * 3), most = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const c = own[v] < K ? shades[0] : shades[1 + ((own[v] - K) % Math.max(1, shades.length - 1))] ?? shades[0];
    const w = 0.12 + 0.72 * sac[v];
    lain[v * 3] = DEEP.r + (c.r - DEEP.r) * w; lain[v * 3 + 1] = DEEP.g + (c.g - DEEP.g) * w; lain[v * 3 + 2] = DEEP.b + (c.b - DEEP.b) * w;
    for (let k = 0; k < K; k++) most[v] = Math.max(most[v], share[v * K + k]);
  }

  // the point of the skin that lies under the middle of each port, and where another's gel would run
  const top = chambers.map((c) => {
    let best = -2, bi = 0;
    for (let v = 0; v < n; v++) {
      const dot = dirs[v * 3] * c.dir.x + dirs[v * 3 + 1] * c.dir.y + dirs[v * 3 + 2] * c.dir.z;
      if (dot > best) { best = dot; bi = v; }
    }
    return bi;
  });
  const vein = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const w = Math.abs(noise3(dirs[v * 3] * 6 + 3, dirs[v * 3 + 1] * 6 + 3, dirs[v * 3 + 2] * 6 + 3, R.seed + 21));
    vein[v] = 1 - sm(0.03, 0.2, w);
  }

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.34,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    sheen: 0.6,
    sheenColor: 0xffb08a,
    emissive: 0x240604,
    envMapIntensity: 1.1,
  });
  // light gets into a membrane and comes out at its edges: it glows where it turns away from the eye
  patch(mat, 'tissue', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  totalEmissiveRadiance += diffuseColor.rgb * pow(turn, 2.4) * 0.55; }',
    );
  });
  // (its skin is drawn from the way each point faces out of the body's middle, so it swells with the bladders)
  atRest(geo, dirs);
  if (dress) skinned(mat, dress.skin, dress);
  mat.userData.pearl = mat.iridescence * 0.55;
  lit(mat, 'flesh', dress?.glow);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;

  let want = 0, held = 0, lead = 0;
  const out = new THREE.Vector3();

  const tissue: Tissue = {
    mesh, chambers, pressure: 0, hold: 0, pearl: 0,
    press(amount = 1, at) {
      want = Math.min(1.7, want + amount);
      // (the lead passes to the next chamber only once the last has let go: pressure never hops from one to another)
      if (at !== undefined) lead = at; else if (held < 0.08) lead = (lead + 1) % Math.max(1, K);
    },
    apex(k, to) {
      const v = top[k];
      return to.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    },
    skin: { pos, normals: () => normal },
    spots(where, count, seed, apart) {
      // taken in a shuffled order, so they fall in loose clumps and not in rows
      const pick = rng(seed), order = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(pick() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const got: number[] = [], near = Math.cos(apart);
      for (const v of order) {
        if (got.length >= count) break;
        if (most[v] > 0.08) continue;
        if (where === 'creases' ? sac[v] > 0.3 : sac[v] < 0.72) continue;
        const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
        if (noise3(x * 3.2 + 1, y * 3.2 + 1, z * 3.2 + 1, seed) < 0) continue;
        if (got.some((g) => x * dirs[g * 3] + y * dirs[g * 3 + 1] + z * dirs[g * 3 + 2] > near)) continue;
        got.push(v);
      }
      return got;
    },
    step(dt, secs) {
      // what was pressed in is held a while, then let go, quickly at the last
      want *= Math.exp(-dt / (want > 0.3 ? 6 : 0.55));
      if (want < tissue.hold) want = tissue.hold;
      held += (want - held) * (1 - Math.exp(-dt / (want > held ? 0.8 : 0.35)));
      let left = held;
      for (let i = 0; i < K; i++) {
        const c = chambers[(lead + i) % K];
        const target = Math.min(1.05, left / c.size);
        left = Math.max(0, left - target * c.size);
        for (let s = 0, h = dt / 4; s < 4; s++) {
          c.vel += (c.pace * c.pace * (target - c.fill) - 2 * 0.52 * c.pace * c.vel) * h;
          c.fill += c.vel * h;
        }
      }

      const base = tissue.pressure * 0.3;
      for (let v = 0; v < n; v++) {
        let f = 0;
        for (let k = 0; k < K; k++) {
          const w = chambers[k].fill * share[v * K + k];
          if (Math.abs(w) > Math.abs(f)) f = w;
        }
        f += base;
        const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
        const breath = 0.012 * Math.sin(secs * 0.9 + x * 3.1 + y * 2.3 + z * 2.7);
        let rho: number, b = 0, a = 0;
        if (f <= 0) {
          rho = rest[v] * (1 + 0.25 * Math.max(-0.4, f)) + breath;
        } else {
          a = sm(0, 0.5, f);
          b = f > 1 ? 1 + (f - 1) * 0.8 : sm(0.35, 1, f);
          rho = rest[v] + breath * (1 - a) + a * (underside - rest[v]) + b * dome[v];
        }
        // above the wall a cap spreads wider than the opening it came through
        const push = 0.9 * b * lean[v];
        d.set(x, y, z);
        if (push > 0) d.set(x + tan[v * 3] * push, y + tan[v * 3 + 1] * push, z + tan[v * 3 + 2] * push).normalize();
        form.put(d, wallR[v] * rho, out);
        pos[v * 3] = out.x; pos[v * 3 + 1] = out.y; pos[v * 3 + 2] = out.z;
        // stretched thin it lets more light through: deep garnet lying back, coral where it is out
        const q = Math.min(1, 0.16 * a + 0.84 * Math.min(1, b) * cap[v]);
        const lr = lain[v * 3], lg = lain[v * 3 + 1], lb = lain[v * 3 + 2];
        let cr = lr + (OUT.r - lr) * q, cg = lg + (OUT.g - lg) * q, cb = lb + (OUT.b - lb) * q;
        if (tissue.pearl > 0) {
          const pw = Math.min(1, tissue.pearl * 1.6) * vein[v] * (0.35 + 0.65 * sac[v]);
          cr += (PEARL.r - cr) * pw; cg += (PEARL.g - cg) * pw; cb += (PEARL.b - cb) * pw;
        }
        colour[v * 3] = cr; colour[v * 3 + 1] = cg; colour[v * 3 + 2] = cb;
      }
      posAttr.needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
      normalsInto(pos, faces, normal);
      geo.getAttribute('normal').needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
  tissue.step(0, 0);
  geo.computeBoundingSphere();
  return tissue;
}
