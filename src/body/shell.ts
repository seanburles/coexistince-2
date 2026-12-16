// The outer body: a rigid lattice grown from a recipe.
//
// It is made in three steps, and each is kept because something later needs it.
//   1. A network: cells scattered over a shaped surface, and the ribs between them.
//   2. A field: for every point in space, how far it is from the nearest rib. Ribs that
//      meet are blended, which is what rounds the junctions.
//   3. A skin over the field, which is the mesh that is drawn.
// The field is also what soft tissue will press against, and a skin drawn this way is
// closed, which is what a printed shell needs.

import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { rng, noise3, type Rand } from './rng';
import { surfaceNets } from './nets';

export interface Form {
  /** how far the body reaches along x, y and z; y is the long axis */
  stretch: [number, number, number];
  /** folds around the long axis, and how deep they go */
  lobes: number;
  fold: number;
  /** slow unevenness of the whole surface */
  bump: number;
  /** narrowing toward one end, a turn along the length, and a lean */
  taper: number;
  twist: number;
  bend: number;
  /** how much of the far end is left open, 0 to 1 */
  open: number;
  /** how much of the near end is left open as well; left out, none. A form open at both ends is a sleeve. */
  base?: number;
  // What follows makes other kinds of body out of the same ball. All of it may be left out.
  /** how far the folds wind round the body as they run along it; left out, a little */
  spiral?: number;
  /** a waist drawn in round the body (above 0) or a belt standing out from it (below), and where along it, -1 to 1 */
  waist?: number;
  waistAt?: number;
  /** how many beads the body is drawn into along its length, and how deep the necks between them go */
  beads?: number;
  bead?: number;
  /** its two ends pressed in (above 0), as an apple's are, or drawn out to points (below), as a spindle's */
  dimple?: number;
  /** limbs standing out from it every way: how many, how far, and how narrow (the higher, the narrower) */
  arms?: number;
  armReach?: number;
  armSharp?: number;
  /** a slow S along its length */
  sway?: number;
}

export interface Recipe {
  seed: number;
  /** how many cells the outer wall has */
  cells: number;
  /** how much the cells crowd toward one end, 0 to 1 */
  grade: number;
  /** rib thickness, as a part of the body's size */
  rib: number;
  /** how much wider than deep a rib is; 1 is round */
  flat: number;
  /** how far ribs flow into one another where they meet */
  web: number;
  /** a second wall inside, as a part of the outer one's size; 0 for none */
  inner: number;
  /** large openings the inner body can leave through */
  ports: number;
  /** the share of junctions drawn out into spines, and how far */
  spikes: number;
  reach: number;
  /** where the spines gather: 1 at the top, as peaks; -1 at the base, as roots; 0 or left out, all round */
  crown?: number;
  /** how the cells are laid out: scattered (0 or left out), or toward 1 in the turning rows of a seed head */
  order?: number;
  /** how unlike in size the cells are from one patch of the wall to the next; left out, a little */
  mixed?: number;
  form: Form;
  /** how finely the field is sampled along the body's longest side */
  res: number;
}

export interface Field {
  /** distance to the lattice at each sample, negative inside a rib */
  data: Float32Array;
  nx: number; ny: number; nz: number;
  h: number;
  ox: number; oy: number; oz: number;
}

/** What the inner body needs to know of the wall it lives behind. */
export interface Wall {
  /** the middle of each cell, as a direction from the body's middle */
  sites: THREE.Vector3[];
  /** which opening each cell belongs to; cells joined into a port share one */
  group: Int32Array;
  /** the cells that were opened into ports */
  ports: number[];
  /** the middles of the cells of the second wall, where there is one, and how far in it stands */
  inner: THREE.Vector3[];
  depth: number;
}

export interface Shell {
  geometry: THREE.BufferGeometry;
  /** kept only where the shell was grown on the page itself; a shell grown aside leaves it behind */
  field?: Field;
  wall: Wall;
  counts: { cells: number; ribs: number; points: number; faces: number };
  ms: { network: number; field: number; skin: number; shade: number };
}

interface Node {
  dir: THREE.Vector3;
  /** which wall it sits on: 1 for the outer, less for the inner */
  s: number;
  lift: number;
  tip: boolean;
  gone: boolean;
  deg: number;
}

interface Rib {
  a: number;
  b: number;
  r: number;
  /** the two cells it runs between */
  l: number;
  q: number;
  cut: boolean;
}

/** One rib as a run of points, each with a thickness, a facing and a flatness. */
interface Line {
  n: number;
  p: Float32Array;
  nrm: Float32Array;
  r: Float32Array;
  fl: Float32Array;
}

const SEG = 7;

/**
 * The body's form: how far the wall stands from the middle in each direction, and how the
 * whole is then drawn out, turned and leaned. The inner body is shaped by the same form,
 * which is what keeps it inside its shell.
 */
export function former(form: Form, seed: number) {
  const [sx, sy, sz] = form.stretch;
  const phase = (seed % 97) * 0.37;
  const wind = form.spiral ?? 1.4;
  // its limbs, where it has them: spread evenly every way, and the whole set turned as the seed has it
  const limbs: THREE.Vector3[] = [];
  if (form.arms && form.armReach) {
    const pick = rng(seed + 977), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(pick() * 6.283, pick() * 6.283, pick() * 6.283));
    for (let i = 0; i < form.arms; i++) {
      const y = form.arms === 1 ? 1 : 1 - (2 * (i + 0.5)) / form.arms, c = Math.sqrt(1 - y * y), a = i * 2.399963;
      limbs.push(new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c).applyQuaternion(turn));
    }
  }
  const sharp = form.armSharp ?? 6;
  const plain = (d: THREE.Vector3) => {
    const az = Math.atan2(d.z, d.x);
    const band = Math.pow(Math.max(0, 1 - d.y * d.y), 0.6);
    const uneven = 0.72 + 0.28 * noise3(Math.cos(az) * 1.3 + 7, Math.sin(az) * 1.3 + 7, 0.5, seed);
    const lobe = form.lobes > 0 ? Math.cos(form.lobes * az + phase + d.y * wind) * band * uneven : 0;
    let r = 1 + form.fold * lobe + form.bump * noise3(d.x * 1.6 + 11, d.y * 1.6 + 11, d.z * 1.6 + 11, seed + 1);
    if (form.waist) { const t = (d.y - (form.waistAt ?? 0)) / 0.36; r *= 1 - form.waist * Math.exp(-t * t); }
    if (form.beads && form.bead) r *= 1 - form.bead * (0.5 + 0.5 * Math.cos(form.beads * Math.PI * (d.y + 1)));
    if (form.dimple) r *= 1 - form.dimple * Math.pow(Math.abs(d.y), 2.5);
    if (limbs.length) {
      let most = 0;
      for (const l of limbs) { const c = d.dot(l); if (c > most) most = c; }
      r *= 1 + form.armReach! * Math.pow(most, sharp);
    }
    return Math.max(0.2, r);
  };
  // (a body drawn into limbs or beads holds about as much as the ball it was made from, and never reaches out of the room)
  let fit = 1;
  if (form.waist || form.bead || form.dimple || limbs.length) {
    const d = new THREE.Vector3();
    let cube = 0, most = 0;
    for (let i = 0; i < 500; i++) {
      const y = 1 - (2 * (i + 0.5)) / 500, c = Math.sqrt(1 - y * y), a = i * 2.399963, r = plain(d.set(Math.cos(a) * c, y, Math.sin(a) * c));
      cube += r * r * r; most = Math.max(most, r);
    }
    fit = Math.min(1 / Math.cbrt(cube / 500), 1.7 / most);
  }
  const radius = (d: THREE.Vector3) => plain(d) * fit;
  /** a point `rr` out from the middle along `d`, after the form has been applied */
  const put = (d: THREE.Vector3, rr: number, out: THREE.Vector3) => {
    let x = d.x * rr * sx;
    const y = d.y * rr * sy;
    let z = d.z * rr * sz;
    const u = y / sy;
    const k = 1 + form.taper * u;
    x *= k; z *= k;
    const a = form.twist * u, ca = Math.cos(a), sa = Math.sin(a);
    const tx = x * ca - z * sa;
    z = x * sa + z * ca;
    x = tx + form.bend * u * u + (form.sway ? form.sway * Math.sin(u * Math.PI) : 0);
    return out.set(x, y, z);
  };
  const place = (d: THREE.Vector3, s: number, lift: number, out: THREE.Vector3) => put(d, radius(d) * s + lift, out);
  return { radius, put, place };
}

/** Points on a ball, kept apart, closer together where the body is to be finer. */
function scatter(n: number, rand: Rand, dense: (d: THREE.Vector3) => number): THREE.Vector3[] {
  const base = Math.sqrt((4 * Math.PI) / n) * 0.82;
  const out: THREE.Vector3[] = [];
  const gap: number[] = [];
  for (let tries = 0; out.length < n && tries < n * 80; tries++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c);
    const g = base / Math.sqrt(dense(d));
    let ok = true;
    for (let i = 0; i < out.length; i++) {
      const m = Math.min(g, gap[i]);
      if (out[i].distanceToSquared(d) < m * m) { ok = false; break; }
    }
    if (ok) { out.push(d); gap.push(g); }
  }
  return out;
}

/**
 * Points on a ball in the turning rows of a seed head, each a golden angle round from the last:
 * a wall laid out so is all one size of cell, in spirals. `order` (0..1) is how strictly the
 * rows are kept; `grade` crowds them toward one end.
 */
function rows(n: number, rand: Rand, order: number, grade: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [], loose = (1 - order) * 0.5 * Math.sqrt((4 * Math.PI) / n);
  const turn = rand() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    let y = 1 - (2 * (i + 0.5)) / n;
    y += 0.42 * grade * (1 - y * y);
    const c = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963 + turn;
    out.push(new THREE.Vector3(Math.cos(a) * c + (rand() - 0.5) * loose, y + (rand() - 0.5) * loose, Math.sin(a) * c + (rand() - 0.5) * loose).normalize());
  }
  return out;
}

/** One wall: the cells, the junctions where three cells meet, and the ribs between junctions. */
function wall(sites: THREE.Vector3[], s: number, nodes: Node[], ribs: Rib[], cell0: number) {
  const hull = new ConvexHull().setFromPoints(sites);
  const faceId = new Map<unknown, number>();
  hull.faces.forEach((f, i) => faceId.set(f, i));
  const siteId = new Map<THREE.Vector3, number>();
  sites.forEach((p, i) => siteId.set(p, i));
  const n0 = nodes.length;
  for (const f of hull.faces) {
    nodes.push({ dir: f.normal.clone().normalize(), s, lift: 0, tip: false, gone: false, deg: 0 });
  }
  hull.faces.forEach((f, i) => {
    let e = f.edge;
    do {
      const j = faceId.get(e.twin.face)!;
      if (j > i) {
        ribs.push({
          a: n0 + i, b: n0 + j, r: 0, cut: false,
          l: cell0 + siteId.get(e.head().point)!, q: cell0 + siteId.get(e.tail().point)!,
        });
      }
      e = e.next;
    } while (e !== f.edge);
  });
}

/**
 * Opens a port: one cell is joined with all the cells round it, into a single wide, rounded
 * opening. The ribs between them are taken away, and no stub is left standing in the gap.
 */
function port(cell: number, ribs: Rib[], joined: [number, number][]): boolean {
  const around = ribs.filter((e) => !e.cut && (e.l === cell || e.q === cell));
  if (around.length < 4) return false;
  const rimmed = new Set<number>();
  for (const e of around) { rimmed.add(e.a); rimmed.add(e.b); }
  for (const e of ribs) {
    if (e.cut || e.l < 0 || !(rimmed.has(e.a) || rimmed.has(e.b))) continue;
    e.cut = true;
    joined.push([e.l, e.q]);
  }
  return true;
}

function network(R: Recipe) {
  const rand = rng(R.seed);
  const nodes: Node[] = [];
  const ribs: Rib[] = [];
  const dense = (d: THREE.Vector3) => {
    const along = 1 + R.grade * 1.6 * d.y;
    const patch = 1 + (R.mixed ?? 0.55) * noise3(d.x * 2.3 + 3, d.y * 2.3 + 3, d.z * 2.3 + 3, R.seed + 5);
    return Math.max(0.3, along * patch);
  };

  const joined: [number, number][] = [];
  const ports: number[] = [];
  const outer = R.order ? rows(R.cells, rand, Math.min(1, R.order), R.grade) : scatter(R.cells, rand, dense);
  wall(outer, 1, nodes, ribs, 0);
  const outerNodes = nodes.length, outerRibs = ribs.length;
  let inner: THREE.Vector3[] = [];
  if (R.inner > 0) {
    inner = scatter(Math.max(24, Math.round(R.cells * 0.55)), rand, dense);
    wall(inner, R.inner, nodes, ribs, outer.length);
  }

  // ports, on the side that faces +x, away from the two ends
  for (let k = 0, tries = 0; k < R.ports && tries < 200; tries++) {
    const c = Math.floor(rand() * outer.length);
    if (outer[c].x < 0.2 || Math.abs(outer[c].y) > 0.6 || ports.some((o) => outer[o].angleTo(outer[c]) < 1.05)) continue;
    if (port(c, ribs, joined)) ports.push(c);
    k++;
  }

  // the open end: junctions past the rim are let go, and ribs that crossed it are left as a fringe
  const rim = 1 - R.form.open * 1.6;
  if (R.form.open > 0) for (const nd of nodes) if (nd.dir.y > rim) nd.gone = true;
  if (R.form.base) for (const nd of nodes) if (nd.dir.y < R.form.base * 1.6 - 1) nd.gone = true;
  for (const e of ribs) if (nodes[e.a].gone && nodes[e.b].gone) e.cut = true;

  // a few ribs carry the body; they follow two or three great rings and are heavier
  const rings = [0, 1, 2].map(() => new THREE.Vector3(rand() - 0.5, (rand() - 0.5) * 0.5, rand() - 0.5).normalize());
  const mid = new THREE.Vector3();
  ribs.forEach((e, i) => {
    e.r = R.rib * (0.72 + 0.5 * rand());
    if (i >= outerRibs) { e.r *= 0.8; return; }
    mid.addVectors(nodes[e.a].dir, nodes[e.b].dir).normalize();
    for (const ring of rings) if (Math.abs(mid.dot(ring)) < 0.07) { e.r *= 1.7; break; }
  });

  const next: number[][] = nodes.map(() => []);
  for (const e of ribs) {
    if (e.cut) continue;
    nodes[e.a].deg++; nodes[e.b].deg++;
    next[e.a].push(e.b); next[e.b].push(e.a);
  }

  // the fringe at the open end
  for (const nd of nodes) {
    if (!nd.gone || nd.deg === 0) continue;
    nd.tip = true;
    nd.lift = R.reach * (0.25 + 0.6 * rand());
  }
  // spines: a junction is drawn outward, and the ribs that met there follow it to a point
  const gather = R.crown ?? 0;
  for (let i = 0; i < outerNodes; i++) {
    const nd = nodes[i];
    if (nd.gone || nd.deg < 3 || rand() > R.spikes * Math.max(0.04, Math.min(3, 1 + gather * 2.4 * nd.dir.y))) continue;
    if (next[i].some((j) => nodes[j].tip)) continue;
    nd.tip = true;
    // (where they gather, they are longer: roots to stand on, peaks to stand up)
    nd.lift = R.reach * (0.45 + 0.9 * rand()) * (1 + 0.7 * Math.max(0, gather * nd.dir.y));
  }

  // struts between the two walls
  if (R.inner > 0) {
    for (let i = outerNodes; i < nodes.length; i++) {
      if (nodes[i].gone || rand() > 0.16) continue;
      let best = -1, bd = -1;
      for (let j = 0; j < outerNodes; j++) {
        if (nodes[j].gone || nodes[j].tip) continue;
        const d = nodes[j].dir.dot(nodes[i].dir);
        if (d > bd) { bd = d; best = j; }
      }
      if (best >= 0) ribs.push({ a: i, b: best, r: R.rib * 0.62, l: -1, q: -1, cut: false });
    }
  }

  // which opening each cell belongs to: its own, or a port's, or the open end's
  const group = new Int32Array(outer.length).map((_, i) => i);
  const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
  for (const [a, b] of joined) group[find(a)] = find(b);
  if (R.form.open > 0) {
    let mouth = -1;
    outer.forEach((p, i) => {
      if (p.y <= rim + 0.08) return;
      if (mouth < 0) mouth = find(i); else group[find(i)] = mouth;
    });
  }
  for (let i = 0; i < group.length; i++) group[i] = find(i);

  return { nodes, ribs: ribs.filter((e) => !e.cut), cells: outer.length, sites: outer, inner, group, ports };
}

function lines(R: Recipe, nodes: Node[], ribs: Rib[]): Line[] {
  const { place } = former(R.form, R.seed);
  const d = new THREE.Vector3(), p = new THREE.Vector3();
  const pu = new THREE.Vector3(), pv = new THREE.Vector3(), po = new THREE.Vector3();
  const u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  const sway = (t: number) => Math.pow(t, 1.8);
  const blend = R.web * R.rib;
  const out: Line[] = [];

  for (const e of ribs) {
    const A = nodes[e.a], B = nodes[e.b];
    const m = A.tip || B.tip ? SEG + 3 : SEG;
    const L: Line = {
      n: m + 1,
      p: new Float32Array((m + 1) * 3), nrm: new Float32Array((m + 1) * 3),
      r: new Float32Array(m + 1), fl: new Float32Array(m + 1),
    };
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      d.copy(A.dir).lerp(B.dir, t).normalize();
      const s = A.s + (B.s - A.s) * t;
      const wa = A.tip ? sway(1 - t) : 0, wb = B.tip ? sway(t) : 0;
      const lift = A.lift * wa + B.lift * wb;
      const drawn = Math.min(1, wa + wb);
      place(d, s, lift, p);

      // which way the wall faces here
      u.crossVectors(d, Math.abs(d.y) < 0.9 ? up : side).normalize();
      v.crossVectors(d, u);
      place(pu.copy(d).addScaledVector(u, 0.02).normalize(), s, lift, pu);
      place(pv.copy(d).addScaledVector(v, 0.02).normalize(), s, lift, pv);
      place(d, s, lift + 0.02, po);
      n.crossVectors(pu.sub(p), pv.sub(p)).normalize();
      if (n.dot(po.sub(p)) < 0) n.negate();

      L.p[i * 3] = p.x; L.p[i * 3 + 1] = p.y; L.p[i * 3 + 2] = p.z;
      L.nrm[i * 3] = n.x; L.nrm[i * 3 + 1] = n.y; L.nrm[i * 3 + 2] = n.z;
      // Where ribs meet, the blending swells them, so each gives a little way toward its ends:
      // the junction is then a web between ribs and not a knot. A drawn rib thins to a point.
      const ea = Math.max(0, 1 - t / 0.3), eb = Math.max(0, 1 - (1 - t) / 0.3);
      const give = 0.75 * blend * (Math.log(Math.max(1, A.deg)) * ea * ea + Math.log(Math.max(1, B.deg)) * eb * eb);
      L.r[i] = Math.max(e.r * 0.45, e.r - give) * (1 - 0.92 * drawn);
      L.fl[i] = e.l < 0 ? 1 : R.flat + (1 - R.flat) * drawn;
    }
    out.push(L);
  }
  return out;
}

/** The field of distances. Each rib is laid in whole, then ribs are blended where they meet. */
function rasterise(all: Line[], R: Recipe): Field {
  const blend = Math.max(1e-4, R.web * R.rib);
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const L of all) {
    for (let i = 0; i < L.n; i++) {
      x0 = Math.min(x0, L.p[i * 3]); x1 = Math.max(x1, L.p[i * 3]);
      y0 = Math.min(y0, L.p[i * 3 + 1]); y1 = Math.max(y1, L.p[i * 3 + 1]);
      z0 = Math.min(z0, L.p[i * 3 + 2]); z1 = Math.max(z1, L.p[i * 3 + 2]);
    }
  }
  const pad0 = R.rib * 3 + blend * 5;
  const h = (Math.max(x1 - x0, y1 - y0, z1 - z0) + pad0 * 2) / R.res;
  const far = Math.max(blend * 4.5, h * 2);
  const pad = R.rib * 2.6 * Math.sqrt(R.flat) + far + h * 2;
  const ox = x0 - pad, oy = y0 - pad, oz = z0 - pad;
  const nx = Math.ceil((x1 - x0 + pad * 2) / h) + 1;
  const ny = Math.ceil((y1 - y0 + pad * 2) / h) + 1;
  const nz = Math.ceil((z1 - z0 + pad * 2) / h) + 1;
  const sxy = nx * ny;
  const S = new Float32Array(sxy * nz);
  let scratch = new Float32Array(1 << 15);

  for (const L of all) {
    // the box this rib can reach
    let ax = nx, ay = ny, az = nz, bx = 0, by = 0, bz = 0;
    for (let i = 0; i < L.n; i++) {
      const reach = L.r[i] * Math.sqrt(L.fl[i]) + far;
      ax = Math.min(ax, Math.floor((L.p[i * 3] - reach - ox) / h));
      ay = Math.min(ay, Math.floor((L.p[i * 3 + 1] - reach - oy) / h));
      az = Math.min(az, Math.floor((L.p[i * 3 + 2] - reach - oz) / h));
      bx = Math.max(bx, Math.ceil((L.p[i * 3] + reach - ox) / h));
      by = Math.max(by, Math.ceil((L.p[i * 3 + 1] + reach - oy) / h));
      bz = Math.max(bz, Math.ceil((L.p[i * 3 + 2] + reach - oz) / h));
    }
    ax = Math.max(0, ax); ay = Math.max(0, ay); az = Math.max(0, az);
    bx = Math.min(nx - 1, bx); by = Math.min(ny - 1, by); bz = Math.min(nz - 1, bz);
    const wx = bx - ax + 1, wy = by - ay + 1, wz = bz - az + 1;
    if (wx <= 0 || wy <= 0 || wz <= 0) continue;
    const size = wx * wy * wz;
    if (scratch.length < size) scratch = new Float32Array(size * 2);
    scratch.fill(1e9, 0, size);

    for (let i = 0; i + 1 < L.n; i++) {
      const Ax = L.p[i * 3], Ay = L.p[i * 3 + 1], Az = L.p[i * 3 + 2];
      const Bx = L.p[i * 3 + 3], By = L.p[i * 3 + 4], Bz = L.p[i * 3 + 5];
      const ex = Bx - Ax, ey = By - Ay, ez = Bz - Az;
      const e2 = ex * ex + ey * ey + ez * ez || 1e-12;
      // nothing is let thinner than the field can hold, or a spine would break into beads
      const ra = Math.max(L.r[i], h * 0.8), rb = Math.max(L.r[i + 1], h * 0.8), fa = L.fl[i], fb = L.fl[i + 1];
      const nax = L.nrm[i * 3], nay = L.nrm[i * 3 + 1], naz = L.nrm[i * 3 + 2];
      const nbx = L.nrm[i * 3 + 3], nby = L.nrm[i * 3 + 4], nbz = L.nrm[i * 3 + 5];
      const reach = Math.max(ra * Math.sqrt(fa), rb * Math.sqrt(fb)) + far;
      const ix0 = Math.max(ax, Math.floor((Math.min(Ax, Bx) - reach - ox) / h));
      const iy0 = Math.max(ay, Math.floor((Math.min(Ay, By) - reach - oy) / h));
      const iz0 = Math.max(az, Math.floor((Math.min(Az, Bz) - reach - oz) / h));
      const ix1 = Math.min(bx, Math.ceil((Math.max(Ax, Bx) + reach - ox) / h));
      const iy1 = Math.min(by, Math.ceil((Math.max(Ay, By) + reach - oy) / h));
      const iz1 = Math.min(bz, Math.ceil((Math.max(Az, Bz) + reach - oz) / h));
      for (let z = iz0; z <= iz1; z++) {
        const pz = oz + z * h - Az;
        for (let y = iy0; y <= iy1; y++) {
          const py = oy + y * h - Ay;
          let k = (ix0 - ax) + (y - ay) * wx + (z - az) * wx * wy;
          for (let x = ix0; x <= ix1; x++, k++) {
            const px = ox + x * h - Ax;
            let t = (px * ex + py * ey + pz * ez) / e2;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const vx = px - ex * t, vy = py - ey * t, vz = pz - ez * t;
            const f = fa + (fb - fa) * t;
            let dist: number;
            if (f === 1) {
              dist = Math.sqrt(vx * vx + vy * vy + vz * vz);
            } else {
              // a rib is a ribbon: wide along the wall, thin through it
              const vn = vx * (nax + (nbx - nax) * t) + vy * (nay + (nby - nay) * t) + vz * (naz + (nbz - naz) * t);
              const vt2 = vx * vx + vy * vy + vz * vz - vn * vn;
              dist = Math.sqrt((vt2 > 0 ? vt2 : 0) / f + vn * vn * f);
            }
            dist -= ra + (rb - ra) * t;
            if (dist < scratch[k]) scratch[k] = dist;
          }
        }
      }
    }

    for (let z = 0, k = 0; z < wz; z++) {
      for (let y = 0; y < wy; y++) {
        let g = ax + (y + ay) * nx + (z + az) * sxy;
        for (let x = 0; x < wx; x++, k++, g++) {
          const dist = scratch[k];
          if (dist < far) S[g] += Math.exp(-dist / blend);
        }
      }
    }
  }

  for (let i = 0; i < S.length; i++) S[i] = S[i] > 0 ? Math.min(far, -blend * Math.log(S[i])) : far;
  return { data: S, nx, ny, nz, h, ox, oy, oz };
}

/**
 * Takes the grain of the field out of the skin. Each point moves toward the middle of its
 * neighbours and then back out by a little more, so thin ribs are smoothed without wasting away.
 */
function relax(pos: Float32Array, idx: Uint32Array, rounds: number) {
  const n = pos.length / 3;
  const sum = new Float32Array(pos.length), cnt = new Uint16Array(n);
  for (let r = 0; r < rounds * 2; r++) {
    const k = r % 2 === 0 ? 0.5 : -0.53;
    sum.fill(0); cnt.fill(0);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      for (let j = 0; j < 3; j++) {
        const pa = pos[a * 3 + j], pb = pos[b * 3 + j], pc = pos[c * 3 + j];
        sum[a * 3 + j] += pb + pc; sum[b * 3 + j] += pa + pc; sum[c * 3 + j] += pa + pb;
      }
      cnt[a] += 2; cnt[b] += 2; cnt[c] += 2;
    }
    for (let v = 0; v < n; v++) {
      const m = cnt[v];
      if (m === 0) continue;
      for (let j = 0; j < 3; j++) pos[v * 3 + j] += (sum[v * 3 + j] / m - pos[v * 3 + j]) * k;
    }
  }
}

const RAYS = (() => {
  const out: number[] = [];
  for (let i = 0; i < 40; i++) {
    const y = 1 - (2 * (i + 0.5)) / 40, r = Math.sqrt(1 - y * y), a = i * 2.39996323;
    out.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  return out;
})();

/**
 * How open each point of the skin is to the room, from 0 (deep among other ribs) to 1.
 * The lattice is taken coarsely, and from each point a fan of lines is walked outward
 * through it; what they pass through dims them. Bone stains by this, and is lit by it.
 */
function shade(F: Field, pos: Float32Array, nor: Float32Array): Float32Array {
  const K = 4;
  const cx = Math.ceil(F.nx / K), cy = Math.ceil(F.ny / K), cz = Math.ceil(F.nz / K);
  const occ = new Float32Array(cx * cy * cz);
  for (let z = 0, i = 0; z < F.nz; z++) {
    for (let y = 0; y < F.ny; y++) {
      const row = ((y / K) | 0) * cx + ((z / K) | 0) * cx * cy;
      for (let x = 0; x < F.nx; x++, i++) if (F.data[i] < 0) occ[row + ((x / K) | 0)] += 1 / (K * K * K);
    }
  }
  const cell = F.h * K, steps = 14;
  const out = new Float32Array(pos.length / 3);
  for (let v = 0; v < out.length; v++) {
    const nx = nor[v * 3], ny = nor[v * 3 + 1], nz = nor[v * 3 + 2];
    // (begun a little way off the surface, so a rib is not counted as hiding itself)
    const px = (pos[v * 3] - F.ox) / cell + nx * 1.1, py = (pos[v * 3 + 1] - F.oy) / cell + ny * 1.1, pz = (pos[v * 3 + 2] - F.oz) / cell + nz * 1.1;
    let seen = 0, of = 0;
    for (let r = 0; r < RAYS.length; r += 3) {
      const dx = RAYS[r], dy = RAYS[r + 1], dz = RAYS[r + 2];
      const c = dx * nx + dy * ny + dz * nz;
      if (c < 0.15) continue;
      let t = 1;
      for (let s = 1; s <= steps && t > 0.03; s++) {
        const x = (px + dx * s) | 0, y = (py + dy * s) | 0, z = (pz + dz * s) | 0;
        if (x < 0 || y < 0 || z < 0 || x >= cx || y >= cy || z >= cz) break;
        const o = occ[x + y * cx + z * cx * cy];
        if (o > 0) t *= 1 - Math.min(1, o * 1.7);
      }
      seen += t * c; of += c;
    }
    out[v] = of > 0 ? seen / of : 1;
  }
  return out;
}

/**
 * The order the lattice grows in. It starts at its lowest junction and runs out along the
 * ribs, each junction reached by the shortest way to it. For every point of the skin this
 * gives the point on the middle line of its rib that it thickens out from (`axis`), and
 * when the growing reaches it, from 0 at the start to 1 at the last tip (`born`).
 */
function growth(nodes: Node[], ribs: Rib[], all: Line[], position: Float32Array) {
  // how long each rib is, and how far along it each of its points lies
  const far: Float32Array[] = all.map((L) => {
    const f = new Float32Array(L.n);
    for (let i = 1; i < L.n; i++) f[i] = f[i - 1] + Math.hypot(L.p[i * 3] - L.p[i * 3 - 3], L.p[i * 3 + 1] - L.p[i * 3 - 2], L.p[i * 3 + 2] - L.p[i * 3 - 1]);
    return f;
  });
  const reach = new Float64Array(nodes.length).fill(Infinity), low = new Float64Array(nodes.length).fill(Infinity);
  const at: number[][] = nodes.map(() => []);
  ribs.forEach((e, i) => {
    at[e.a].push(i); at[e.b].push(i);
    low[e.a] = Math.min(low[e.a], all[i].p[1]); low[e.b] = Math.min(low[e.b], all[i].p[(all[i].n - 1) * 3 + 1]);
  });
  // from the lowest junction outward; a part that no rib joins to the rest starts later, from its own lowest
  let most = 0;
  for (;;) {
    let root = -1;
    for (let i = 0; i < nodes.length; i++) if (reach[i] === Infinity && at[i].length > 0 && (root < 0 || low[i] < low[root])) root = i;
    if (root < 0) break;
    reach[root] = most * 0.3;
    const open = new Set<number>([root]);
    while (open.size > 0) {
      let u = -1;
      for (const k of open) if (u < 0 || reach[k] < reach[u]) u = k;
      open.delete(u);
      for (const i of at[u]) {
        const v = ribs[i].a === u ? ribs[i].b : ribs[i].a, d = reach[u] + far[i][all[i].n - 1];
        if (d < reach[v]) { reach[v] = d; open.add(v); }
      }
    }
    for (let i = 0; i < nodes.length; i++) if (reach[i] !== Infinity) most = Math.max(most, reach[i]);
  }
  most = Math.max(most, 1e-6);
  // when the growing reaches each point of each rib: from whichever end it comes to first
  const when: Float32Array[] = all.map((L, i) => {
    const w = new Float32Array(L.n), len = far[i][L.n - 1];
    for (let k = 0; k < L.n; k++) w[k] = Math.min(reach[ribs[i].a] + far[i][k], reach[ribs[i].b] + len - far[i][k]) / most;
    return w;
  });
  // the points of every rib, kept by where they are, so the nearest to a point of the skin is found without looking at them all
  const H = 0.07, cells = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) => ((Math.floor(x / H) + 512) * 1024 + Math.floor(y / H) + 512) * 1024 + Math.floor(z / H) + 512;
  all.forEach((L, i) => {
    for (let k = 0; k < L.n; k++) {
      const c = key(L.p[k * 3], L.p[k * 3 + 1], L.p[k * 3 + 2]);
      let list = cells.get(c);
      if (!list) cells.set(c, (list = []));
      list.push(i * 32 + k);
    }
  });
  const n = position.length / 3, axis = new Float32Array(n * 3), born = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const x = position[v * 3], y = position[v * 3 + 1], z = position[v * 3 + 2];
    let best = -1, near = Infinity;
    for (let ring = 1; ring <= 3 && best < 0; ring++) {
      for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (let c = -ring; c <= ring; c++) {
        const list = cells.get(key(x + a * H, y + b * H, z + c * H));
        if (!list) continue;
        for (const id of list) {
          const L = all[id >> 5], k = id & 31, d = (L.p[k * 3] - x) ** 2 + (L.p[k * 3 + 1] - y) ** 2 + (L.p[k * 3 + 2] - z) ** 2;
          if (d < near) { near = d; best = id; }
        }
      }
    }
    if (best < 0) { axis[v * 3] = x; axis[v * 3 + 1] = y; axis[v * 3 + 2] = z; born[v] = 1; continue; }
    // the nearest place on the two stretches of the rib that meet at that point
    const i = best >> 5, k = best & 31, L = all[i];
    let ax = L.p[k * 3], ay = L.p[k * 3 + 1], az = L.p[k * 3 + 2], w = when[i][k], d2 = near;
    for (const j of [k - 1, k]) {
      if (j < 0 || j + 1 >= L.n) continue;
      const px = L.p[j * 3], py = L.p[j * 3 + 1], pz = L.p[j * 3 + 2], qx = L.p[j * 3 + 3] - px, qy = L.p[j * 3 + 4] - py, qz = L.p[j * 3 + 5] - pz;
      const u = Math.min(1, Math.max(0, ((x - px) * qx + (y - py) * qy + (z - pz) * qz) / Math.max(1e-9, qx * qx + qy * qy + qz * qz)));
      const cx = px + qx * u, cy = py + qy * u, cz = pz + qz * u, d = (cx - x) ** 2 + (cy - y) ** 2 + (cz - z) ** 2;
      if (d <= d2) { d2 = d; ax = cx; ay = cy; az = cz; w = when[i][j] + (when[i][j + 1] - when[i][j]) * u; }
    }
    axis[v * 3] = ax; axis[v * 3 + 1] = ay; axis[v * 3 + 2] = az;
    born[v] = w;
  }
  return { axis, born };
}

export function growShell(R: Recipe): Shell {
  const t0 = performance.now();
  const net = network(R);
  const all = lines(R, net.nodes, net.ribs);
  const t1 = performance.now();
  const field = rasterise(all, R);
  const t2 = performance.now();
  const skin = surfaceNets(field.data, field.nx, field.ny, field.nz, field.h, field.ox, field.oy, field.oz);
  relax(skin.position, skin.index, 3);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(skin.position, 3));
  geometry.setIndex(new THREE.BufferAttribute(skin.index, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const t3 = performance.now();
  geometry.setAttribute('aAO', new THREE.BufferAttribute(shade(field, skin.position, geometry.getAttribute('normal').array as Float32Array), 1));
  const grown = growth(net.nodes, net.ribs, all, skin.position);
  geometry.setAttribute('aAxis', new THREE.BufferAttribute(grown.axis, 3));
  geometry.setAttribute('aBorn', new THREE.BufferAttribute(grown.born, 1));
  const t4 = performance.now();

  return {
    geometry, field,
    wall: { sites: net.sites, group: net.group, ports: net.ports, inner: net.inner, depth: R.inner },
    counts: { cells: net.cells, ribs: net.ribs.length, points: skin.position.length / 3, faces: skin.index.length / 3 },
    ms: { network: t1 - t0, field: t2 - t1, skin: t3 - t2, shade: t4 - t3 },
  };
}

const FORM: Form = { stretch: [1, 1, 1], lobes: 0, fold: 0, bump: 0.06, taper: 0, twist: 0, bend: 0, open: 0 };
const BASE: Recipe = {
  seed: 1, cells: 150, grade: 0.2, rib: 0.022, flat: 1.6, web: 0.7,
  inner: 0, ports: 0, spikes: 0, reach: 0.4, form: FORM, res: 256,
};

/** Starting points, each after one of the shell studies in the brief. */
export const STUDIES: Record<string, Recipe> = {
  crown: {
    ...BASE, seed: 11, cells: 110, grade: 0.25, rib: 0.026, flat: 2, web: 0.6, inner: 0.66, spikes: 0.2, reach: 0.4,
    form: { ...FORM, stretch: [1, 0.94, 1], bump: 0.09 },
  },
  mantle: {
    ...BASE, seed: 4, cells: 170, grade: -0.45, rib: 0.02, flat: 2.1, inner: 0.82, spikes: 0.03, reach: 0.34,
    form: { ...FORM, stretch: [0.62, 1.55, 0.44], bump: 0.1, taper: -0.32, twist: 0.7, bend: 0.16, open: 0.2 },
  },
  folds: {
    ...BASE, seed: 7, cells: 190, grade: 0.1, rib: 0.023, flat: 1.8, ports: 3, spikes: 0.07, reach: 0.3,
    form: { ...FORM, stretch: [1, 0.86, 1], lobes: 5, fold: 0.3, bump: 0.08, twist: 0.35 },
  },
  arms: {
    ...BASE, seed: 9, cells: 160, grade: 0, rib: 0.021, flat: 1.9, spikes: 0.04, reach: 0.4,
    form: { ...FORM, stretch: [1, 0.5, 1], lobes: 3, fold: 0.62, bump: 0.07, twist: 0.5, bend: 0.1 },
  },
};
