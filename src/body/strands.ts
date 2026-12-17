// An inner body of strands: a few threads of pearl gel, one along each arm of the shell,
// meeting in a wet knot at the hub. Each is swollen at its nodes and thin between, and has
// one side branch. Beads of gel travel along them, out toward the tips or back to the hub
// as the source says, and a bead that passes a branch loses some of itself into it.
//
// One strand can be put out through the pore at its tip, to touch another body. What it
// takes from that body comes in as beads of the other's colour, runs to the hub, and
// spreads into the other strands, each in its own time.
//
// The knot is its heart (see pulse.ts). It swells on the beat, and the beat goes out along every strand from there as
// a slight thickening that travels to the tip: so the strands are seen to carry something even when no bead is on them.

import * as THREE from 'three';
import { former, type Recipe, type Wall } from './shell';
import type { Skin } from './tissue';
import { noise3, rng } from './rng';
import { lit, patch } from './light';
import { atRest, skinned, type Dress } from './skin';
import type { Pulse } from './pulse';

export interface Strands {
  mesh: THREE.Mesh;
  count: number;
  /** which way the gel is going: 1 out toward the tips, −1 back to the hub */
  flow: number;
  /** the strand that is put out, how far (0 to 1), and the point it is put out to, in the body's own space */
  lead: number;
  reach: number;
  toward: THREE.Vector3;
  /** 0 to 1: the put-out strand thins toward breaking, a little short of its end */
  neck: number;
  /** how much of another body's tissue it holds, 0 to 1 */
  taken: number;
  /** the way out of a strand's pore, and where the strand ends just now, both in the body's own space */
  way(k: number, out: THREE.Vector3): THREE.Vector3;
  tip(k: number, out: THREE.Vector3): THREE.Vector3;
  /** a bead of the other body's tissue enters at the tip of the leading strand */
  take(amount: number): void;
  /** a bead of its own gel is sent out along the leading strand; `arrived` is called when it gets there */
  give(amount: number, arrived: () => void): void;
  /** the gel as it is just now, for smaller things to ride on */
  skin: Skin;
  /** points to ride at: round the swollen nodes of the strands, or on the core where they meet */
  spots(where: 'nodes' | 'core', count: number, seed: number): number[];
  /** it is touched, as hard as `power` (0..1): whichever way its gel was going, it is drawn back to the hub, fast, and then let go */
  flinch(power: number): void;
  step(dt: number, secs: number): void;
  dispose(): void;
}

interface Bead { s: number; vol: number; dir: number; other: boolean; split: boolean; arrived?: () => void }

interface Tube {
  rings: number;
  /** where its first ring is in the buffers */
  at: number;
  beads: Bead[];
  /** for a branch: the strand it leaves, and where along it */
  parent: number;
  from: number;
  /** the middle of ring i, for a path position s */
  path(s: number, out: THREE.Vector3): THREE.Vector3;
  nodes: number[];
  wait: number;
  /** how far the other body's tissue has come into it, 0 to 1 */
  lag: number;
}

const SIDES = 9, RINGS = 60, TWIG = 22;
const PEARL = new THREE.Color(0xb9d2da), OTHER = new THREE.Color(0xf0875a);
const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function growStrands(R: Recipe, wall: Wall, core?: number, gel?: number, dress?: Dress, heart?: Pulse): Strands {
  const GEL = gel === undefined ? PEARL : new THREE.Color(gel), GLINT = GEL.clone().lerp(new THREE.Color(0xffffff), 0.6);
  const CORE = core === undefined ? GEL : new THREE.Color(core);
  const form = former(R.form, R.seed);
  const rand = rng(R.seed + 311);
  const up = new THREE.Vector3(0, 1, 0);

  // the arms: where the folds of the shell stand furthest out; a body without folds gets three ways apart
  const arms: THREE.Vector3[] = [];
  const count = R.form.lobes >= 2 ? Math.min(5, R.form.lobes) : 3;
  if (R.form.lobes >= 2) {
    // (the fold is a cosine round the long axis; it is greatest where its phase is a whole turn)
    const phase = (R.seed % 97) * 0.37;
    for (let k = 0; k < count; k++) {
      const az = (Math.PI * 2 * k - phase) / R.form.lobes;
      arms.push(new THREE.Vector3(Math.cos(az), 0, Math.sin(az)));
    }
  } else {
    for (let k = 0; k < count; k++) arms.push(new THREE.Vector3(Math.cos(k * 2.1), 0.2 * (k - 1), Math.sin(k * 2.1)).normalize());
  }
  // each strand ends under the middle of the cell nearest its arm: a pore it could leave by
  const nearest = (d: THREE.Vector3, least = 0, most = 9) => {
    let best: THREE.Vector3 | null = null, ba = 9;
    for (const p of wall.sites) {
      const a = p.angleTo(d);
      if (a >= least && a <= most && a < ba) { ba = a; best = p; }
    }
    return best ?? d;
  };

  const tubes: Tube[] = [];
  let pulled = 0;
  const d = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3();
  const strands: Strands = {
    mesh: null as unknown as THREE.Mesh, count, flow: 0.4, lead: 0, reach: 0, toward: new THREE.Vector3(), neck: 0, taken: 0,
    flinch(power) { pulled = Math.max(pulled, power); },
    way: (k, out) => out.copy(ends[k]),
    tip: (k, out) => tubes[k].path(k === strands.lead ? 1 + strands.reach : 1, out),
    take(amount) {
      tubes[strands.lead].beads.push({ s: 1 + strands.reach, vol: amount, dir: -1, other: true, split: true });
    },
    give(amount, arrived) {
      tubes[strands.lead].beads.push({ s: 0.05, vol: amount, dir: 1, other: false, split: true, arrived });
    },
    skin: null as unknown as Skin,
    spots: () => [],
    step: () => {},
    dispose: () => {},
  };

  const ends: THREE.Vector3[] = [];
  arms.forEach((arm, k) => {
    const end = nearest(arm).clone();
    ends.push(end);
    const wob = rand() * 40, depth = form.radius(end) * 0.9;
    const path = (s: number, out: THREE.Vector3) => {
      if (s <= 1) {
        // along the arm, wandering a little, and turning to its pore as it nears the wall
        const w = Math.sin(s * Math.PI) * 0.1;
        d.set(arm.x + w * noise3(s * 3 + wob, 1, 2, R.seed), arm.y + w * 1.6 * noise3(s * 3 + wob, 5, 7, R.seed), arm.z + w * noise3(s * 3 + wob, 9, 4, R.seed));
        d.lerp(end, sm(0.55, 1, s)).normalize();
        return form.put(d, s * depth, out);
      }
      // put out: straight out of the pore at first, then over to what it is reaching for
      form.put(end, depth, a3);
      const t = Math.min(1, s - 1), far = a3.distanceTo(strands.toward);
      form.put(end, depth + far * 0.45, b3);
      c3.copy(strands.toward);
      const u = 1 - t;
      return out.set(u * u * a3.x + 2 * u * t * b3.x + t * t * c3.x, u * u * a3.y + 2 * u * t * b3.y + t * t * c3.y, u * u * a3.z + 2 * u * t * b3.z + t * t * c3.z);
    };
    tubes.push({ rings: RINGS, at: 0, beads: [], parent: -1, from: 0, path, nodes: [0.26 + rand() * 0.06, 0.52 + rand() * 0.06, 0.78 + rand() * 0.05], wait: k * 1.7, lag: 0 });
  });
  // one side branch to a strand, from its middle node to a pore a little way round
  arms.forEach((arm, k) => {
    const from = tubes[k].nodes[1];
    const to = nearest(arm, 0.42, 0.95).clone(), depth = form.radius(to) * 0.84;
    const root = new THREE.Vector3(), tipAt = new THREE.Vector3(), bow = new THREE.Vector3();
    const path = (s: number, out: THREE.Vector3) => {
      tubes[k].path(from, root);
      form.put(to, depth, tipAt);
      bow.copy(root).lerp(tipAt, 0.5).multiplyScalar(1.08);
      const u = 1 - s;
      return out.set(u * u * root.x + 2 * u * s * bow.x + s * s * tipAt.x, u * u * root.y + 2 * u * s * bow.y + s * s * tipAt.y, u * u * root.z + 2 * u * s * bow.z + s * s * tipAt.z);
    };
    tubes.push({ rings: TWIG, at: 0, beads: [], parent: k, from, path, nodes: [0.6], wait: 0, lag: 0 });
  });

  // Its heart is the knot: the beat starts there, in the middle, and goes outward along every strand at once.
  if (heart) {
    const seats: number[] = [], at = new THREE.Vector3();
    for (const t of tubes) for (const s of [0, 0, 1]) { t.path(s, at); seats.push(at.x, at.y, at.z); }
    heart.seat(seats);
    heart.outward();
  }
  // the buffers: every tube's rings, then the knot at the hub
  let rings = 0;
  for (const t of tubes) { t.at = rings; rings += t.rings; }
  const knot = new THREE.IcosahedronGeometry(1, 3);
  const knotDirs = (knot.getAttribute('position').array as Float32Array).slice();
  const knotN = knotDirs.length / 3;
  const n = rings * SIDES + knotN;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const index: number[] = [];
  for (const t of tubes) {
    for (let i = 0; i + 1 < t.rings; i++) {
      for (let j = 0; j < SIDES; j++) {
        const a = (t.at + i) * SIDES + j, b = (t.at + i) * SIDES + ((j + 1) % SIDES), c = a + SIDES, e = b + SIDES;
        index.push(a, b, c, b, e, c);
      }
    }
  }
  for (let i = 0; i < knotN; i += 3) index.push(rings * SIDES + i, rings * SIDES + i + 1, rings * SIDES + i + 2);
  knot.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08,
    sheen: 0.8, sheenColor: 0xd7ecff, iridescence: 0.75, iridescenceIOR: 1.35,
    emissive: 0x0c1a1e, envMapIntensity: 1.5,
  });
  // gel lets light through: it brightens where it turns away from the eye
  patch(mat, 'strands', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  totalEmissiveRadiance += diffuseColor.rgb * pow(turn, 2.0) * 0.45; }',
    );
  });
  if (dress) skinned(mat, dress.skin, dress);
  mat.userData.pearl = 0.3;
  lit(mat, 'flesh', dress?.glow);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  strands.mesh = mesh;
  strands.skin = { pos, normals: () => nor };
  strands.spots = (where, count, seed) => {
    const pick = rng(seed), got: number[] = [];
    if (where === 'core') {
      // spread over the core, no two close together
      for (let tries = 0; got.length < count && tries < count * 60; tries++) {
        const v = Math.floor(pick() * knotN);
        const x = knotDirs[v * 3], y = knotDirs[v * 3 + 1], z = knotDirs[v * 3 + 2];
        if (got.every((g) => { const o = g - rings * SIDES; return x * knotDirs[o * 3] + y * knotDirs[o * 3 + 1] + z * knotDirs[o * 3 + 2] < 0.9; })) got.push(rings * SIDES + v);
      }
      return got;
    }
    // round the nodes of every strand but the one that is put out, whose rings slide as it reaches
    const rim: number[] = [];
    tubes.forEach((t, ti) => {
      if (ti === 0) return;
      for (let i = 0; i < t.rings; i++) {
        const s = i / (t.rings - 1);
        if (t.nodes.some((node) => Math.abs(s - node) < (t.parent >= 0 ? 0.1 : 0.03))) for (let j = 0; j < SIDES; j++) rim.push((t.at + i) * SIDES + j);
      }
    });
    for (let tries = 0; got.length < Math.min(count, rim.length) && tries < count * 40; tries++) {
      const v = rim[Math.floor(pick() * rim.length)];
      if (!got.includes(v)) got.push(v);
    }
    return got;
  };

  const mids = new Float32Array(Math.max(RINGS, TWIG) * 3);
  const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
  const thick = 0.05;
  // (how far the knot is swollen by what has come home to it, and how far it is still to swell: it takes a bead in over a moment, not in one frame)
  let knotSwell = 0, knotTo = 0;

  strands.step = (dt, secs) => {
    pulled *= Math.exp(-dt / 1.5);
    const startled = pulled > 0.12;
    const flow = startled ? -1 : strands.flow, way = flow >= 0 ? 1 : -1, speed = (0.05 + 0.13 * Math.abs(flow)) * (startled ? 1 + 2.2 * pulled : 1);

    // what has been taken spreads: down the leading strand first, then out into the others, one after another
    for (let k = 0; k < count; k++) {
      const order = (k - strands.lead + count) % count;
      const want = order === 0 ? Math.min(1, strands.taken / 0.4) : Math.min(1, Math.max(0, (strands.taken - 0.3 - 0.14 * (order - 1)) / 0.45));
      tubes[k].lag += (want - tubes[k].lag) * (1 - Math.exp(-dt / (1.2 + order * 1.4)));
    }
    knotSwell += (knotTo - knotSwell) * (1 - Math.exp(-dt / 0.16)); knotTo *= Math.exp(-dt / 0.9);

    tubes.forEach((t, ti) => {
      const branch = t.parent >= 0;
      const leading = !branch && ti === strands.lead;
      const len = leading ? 1 + strands.reach : 1;

      // the strand's own beads: one sets out every so often, from the hub or from the tip as the gel is going
      if (!branch && (t.wait -= dt) < 0) {
        t.wait = (4.5 + 3 * ((ti * 0.37) % 1)) / (0.35 + Math.abs(flow));
        t.beads.push({ s: way > 0 ? 0.04 : 1, vol: 0.8 + 0.4 * ((secs * 0.61 + ti) % 1), dir: way, other: false, split: false });
      }
      for (let i = t.beads.length - 1; i >= 0; i--) {
        const b = t.beads[i], was = b.s;
        b.s += b.dir * (b.arrived || (b.other && !branch) ? 0.3 : speed) * dt * (branch ? 1.6 : 1);
        // passing the branch on its way out, it loses a third of itself into it
        if (!branch && !b.split && b.dir > 0 && was < t.nodes[1] && b.s >= t.nodes[1]) {
          b.split = true;
          tubes[count + ti].beads.push({ s: 0.02, vol: b.vol * 0.4, dir: 1, other: b.other, split: true });
          b.vol *= 0.66;
        }
        if (b.s > len) { b.arrived?.(); t.beads.splice(i, 1); }
        else if (b.s < 0.02) {
          if (b.other) strands.taken = Math.min(1, strands.taken + b.vol);
          knotTo = Math.min(1, knotTo + 0.5 * b.vol);
          t.beads.splice(i, 1);
        }
      }

      for (let i = 0; i < t.rings; i++) {
        t.path((i / (t.rings - 1)) * len, P);
        mids[i * 3] = P.x; mids[i * 3 + 1] = P.y; mids[i * 3 + 2] = P.z;
      }
      for (let i = 0; i < t.rings; i++) {
        const s = (i / (t.rings - 1)) * len;
        const i0 = Math.max(0, i - 1), i1 = Math.min(t.rings - 1, i + 1);
        T.set(mids[i1 * 3] - mids[i0 * 3], mids[i1 * 3 + 1] - mids[i0 * 3 + 1], mids[i1 * 3 + 2] - mids[i0 * 3 + 2]).normalize();
        N.crossVectors(T, Math.abs(T.y) > 0.9 ? B.set(1, 0, 0) : up).normalize();
        B.crossVectors(T, N);

        // thin toward the tip, swollen at the nodes, and closed at the end with a small bulb
        let r = thick * (branch ? 0.55 : 1) * (1 - 0.5 * Math.min(1, s));
        for (const node of t.nodes) r *= 1 + 0.85 * Math.exp(-(((s - node) / 0.04) ** 2));
        // (put out, it is drawn thinner, but never so thin it is lost against the dark)
        if (!branch && s > 1) r = Math.max(r * 0.8, thick * 0.42);
        const end = len - s;
        r *= sm(0, 0.03, end) * (1 + 0.9 * Math.exp(-(((end - 0.035) / 0.03) ** 2)));
        if (branch) r *= sm(0, 0.12, s) * 0.6 + 0.4;
        if (leading && strands.neck > 0 && strands.reach > 0.05) r *= 1 - strands.neck * Math.exp(-(((s - (1 + strands.reach * 0.78)) / 0.07) ** 2));

        // beads, and the other body's tissue where it has come
        let swell = 0, foreign = 0, glint = 0;
        for (const b of t.beads) {
          // (a bead gathers as it sets out and is taken in as it arrives: it is never there, or gone, all at once)
          const g = Math.exp(-(((s - b.s) / 0.045) ** 2)) * b.vol * sm(0.02, 0.14, b.s) * sm(len + 0.005, len - 0.06, b.s);
          swell += g;
          if (b.other) foreign += g; else glint += g;
        }
        const came = branch ? tubes[t.parent].lag * 0.7 : t.lag;
        const inside = branch ? sm(1 - came * 1.1, 1.05 - came, 1 - s) * came : leading ? sm(1 - came * 1.05, 1.02 - came, s) : sm(came * 0.75 + 0.03, came * 0.75 - 0.08, s) * (came > 0.02 ? 1 : 0);
        const patch = inside * (0.45 + 0.55 * sm(-0.2, 0.3, noise3(s * 9 + ti * 7, 2, 3, R.seed)));
        // (where the other's tissue lies, the strand keeps the other's slow pulse, each strand a little behind the last)
        r *= 1 + 1.25 * swell + patch * (0.35 + 0.3 * Math.sin(secs * 1.5 - s * 5 - ti * 1.3));
        r += 0.0012 * Math.sin(secs * 1.1 + s * 9 + ti);
        // the beat, going out along it
        if (heart) r *= 1 + 0.2 * heart.beat(heart.late(mids[i * 3], mids[i * 3 + 1], mids[i * 3 + 2]));

        const w = Math.min(1, Math.max(foreign, patch * 0.85)), gl = Math.min(1, glint * 0.7);
        const cr = GEL.r + (GLINT.r - GEL.r) * gl, cg = GEL.g + (GLINT.g - GEL.g) * gl, cb = GEL.b + (GLINT.b - GEL.b) * gl;
        for (let j = 0; j < SIDES; j++) {
          const a = (j / SIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = ((t.at + i) * SIDES + j) * 3;
          const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
          pos[o] = mids[i * 3] + nx * r; pos[o + 1] = mids[i * 3 + 1] + ny * r; pos[o + 2] = mids[i * 3 + 2] + nz * r;
          nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
          col[o] = cr + (OTHER.r - cr) * w; col[o + 1] = cg + (OTHER.g - cg) * w; col[o + 2] = cb + (OTHER.b - cb) * w;
        }
      }
    });

    // the core: a lobed organ of its own colour where the strands meet, which takes a beat when a bead comes home
    const kr = thick * 3.1 * (1 + 0.3 * knotSwell + (heart ? 0.14 * heart.beat(0) : 0.05 * Math.sin(secs * 1.3))), kw = Math.min(0.7, strands.taken * 1.2), lit = 1 + 0.9 * knotSwell;
    for (let v = 0; v < knotN; v++) {
      const o = (rings * SIDES + v) * 3, x = knotDirs[v * 3], y = knotDirs[v * 3 + 1], z = knotDirs[v * 3 + 2];
      const lump = 1 + 0.34 * noise3(x * 1.3 + 4, y * 1.3 + 4, z * 1.3 + 4, R.seed + 5);
      pos[o] = x * kr * lump; pos[o + 1] = y * kr * lump * 0.8; pos[o + 2] = z * kr * lump;
      nor[o] = x; nor[o + 1] = y; nor[o + 2] = z;
      col[o] = (CORE.r + (OTHER.r - CORE.r) * kw) * lit; col[o + 1] = (CORE.g + (OTHER.g - CORE.g) * kw) * lit; col[o + 2] = (CORE.b + (OTHER.b - CORE.b) * kw) * lit;
    }
    geo.getAttribute('position').needsUpdate = true;
    geo.getAttribute('normal').needsUpdate = true;
    geo.getAttribute('color').needsUpdate = true;
  };
  strands.dispose = () => { geo.dispose(); mat.dispose(); };
  strands.step(0, 0);
  atRest(geo);
  return strands;
}
