// What two bodies make between them when they join.
//
// A bridge. Tendrils of gel go out from the bone about each body's leading port, each toward
// one from the other body, feeling about as it goes. Where two meet they close into one
// thread. Then the threads harden: bone creeps along each from its root until it closes at
// the middle, and the crossing threads stand as a lattice the two bodies share. When they
// divide the bone gives way where it closed, and each body keeps its stumps, as scars.
//
// A bud: a small body grown from a recipe that takes something from each parent. It is its
// own body from the moment it is let go.

import * as THREE from 'three';
import { boneMaterial, finished, FINISHES, type Finish, type FinishName } from '../body/bone';

const asFinish = (f: FinishName | Finish): Finish => (typeof f === 'string' ? FINISHES[f] : f);
import { lit, patch } from '../body/light';
import { closed, type Recipe } from '../body/shell';
import { growBody, OWN_SKIN, type Body, type Element, type Inner, type Look } from './stage';

export interface Bridge {
  /** how far the tendrils have reached toward their partners, and how far bone has hardened along them, each 0 to 1 */
  reach: number;
  hard: number;
  /** while true the tendrils follow the two bodies; when let go, each half keeps the shape it had and goes with its own body */
  live: boolean;
  /** choose afresh which tendril goes to which, for the way the two bodies now stand */
  pair(): void;
  set(reach: number, hard: number): void;
  step(dt: number, secs: number, calm: boolean): void;
  dispose(): void;
}

/** tendrils from each body; how many places round each crosses over; the rings and sides of each tube; how thick gel and bone are */
const N = 12, CROSS = 3, RINGS = 24, SIDES = 7, GEL = 0.017, BONE = 0.027, STAGGER = 0.6;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const bump = (x: number, w: number) => Math.exp(-(x * x) / (w * w));

/** Places on the bone about a body's leading port for tendrils to leave from: one in each part of the ring round it. */
function rootsOf(body: Body): { at: THREE.Vector3; out: THREE.Vector3 }[] {
  const pos = body.shell.geometry.getAttribute('position').array as Float32Array, nor = body.shell.geometry.getAttribute('normal').array as Float32Array;
  const axis = body.mark.clone().normalize(), L = body.mark.length();
  const u = new THREE.Vector3(Math.abs(axis.x) > 0.9 ? 0 : 1, Math.abs(axis.x) > 0.9 ? 1 : 0, 0);
  u.addScaledVector(axis, -u.dot(axis)).normalize();
  const v = new THREE.Vector3().crossVectors(axis, u);
  const pick = (lo: number, hi: number) => {
    const best = new Array<number>(N).fill(-1), score = new Array<number>(N).fill(-Infinity);
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2], along = x * axis.x + y * axis.y + z * axis.z;
      if (along < 0.2 * L) continue;
      const px = x - axis.x * along, py = y - axis.y * along, pz = z - axis.z * along, r = Math.hypot(px, py, pz);
      if (r < lo * L || r > hi * L) continue;
      // (only the outer face of a rib will do)
      if ((nor[i] * x + nor[i + 1] * y + nor[i + 2] * z) / Math.hypot(x, y, z) < 0.55) continue;
      const bin = Math.floor((Math.atan2(px * v.x + py * v.y + pz * v.z, px * u.x + py * u.y + pz * u.z) / (2 * Math.PI) + 1) * N) % N;
      const sc = along - Math.abs(r - ((lo + hi) / 2) * L) * 0.6;
      if (sc > score[bin]) { score[bin] = sc; best[bin] = i; }
    }
    return best;
  };
  let best = pick(0.36, 0.6);
  if (best.some((b) => b < 0)) { const wide = pick(0.18, 0.72); best = best.map((b, i) => (b < 0 ? wide[i] : b)); }
  return best.filter((b) => b >= 0).map((i) => ({ at: new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]), out: new THREE.Vector3(nor[i], nor[i + 1], nor[i + 2]) }));
}

/** n tubes in one mesh, to be drawn afresh each frame */
function tubes(n: number, mat: THREE.Material, extra: 'color' | 'aAO') {
  const count = n * RINGS * SIDES, index: number[] = [];
  for (let t = 0; t < n; t++) for (let r = 0; r < RINGS - 1; r++) for (let k = 0; k < SIDES; k++) {
    const a = (t * RINGS + r) * SIDES + k, b = (t * RINGS + r) * SIDES + ((k + 1) % SIDES), c = a + SIDES, d = b + SIDES;
    index.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), more = new Float32Array(count * (extra === 'color' ? 3 : 1)).fill(1);
  for (const [name, arr, size] of [['position', pos, 3], ['normal', nor, 3], [extra, more, extra === 'color' ? 3 : 1]] as const) {
    const at = new THREE.BufferAttribute(arr, size);
    at.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, at);
  }
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, pos, nor, more };
}

/** The bridge two bodies may build. It is theirs for good: made once, and kept as scars between joinings. */
export function growBridge(a: Body, b: Body, colours: [string, string], seed = 1): Bridge {
  let k = seed * 9301 + 49297;
  const rand = () => ((k = (k * 233280 + 12345) % 2147483647), (k % 10007) / 10007);
  const ra = rootsOf(a), rb = rootsOf(b), n = Math.min(ra.length, rb.length);
  // each body's half hardens into that body's own kind of bone; it sets solid, whatever the body is
  const boneOf = (body: Body) => boneMaterial({ ...asFinish(finished(body.look.bone ?? 'raw', body.look.surface)), clear: 0 }, { tint: body.look.boneTint, pick: body.recipe.seed, closed: closed(body.recipe) });
  const boneMats = [boneOf(a), boneOf(b)];
  const gelMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.6, sheenColor: 0xffffff, envMapIntensity: 1.3 });
  // gel lets light through, and has a little of its own
  patch(gelMat, 'bridge gel', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  totalEmissiveRadiance += diffuseColor.rgb * (0.55 + pow(turn, 2.0) * 0.9); }',
    );
  });
  lit(gelMat, 'flesh');
  const half = (body: Body, roots: { at: THREE.Vector3; out: THREE.Vector3 }[], colour: string, boneMat: THREE.Material) => {
    const gel = tubes(n, gelMat, 'color'), bone = tubes(n, boneMat, 'aAO');
    body.group.add(gel.mesh, bone.mesh);
    const base = new THREE.Color(colour);
    return {
      body, roots: roots.slice(0, n), gel, bone, base, pale: base.clone().lerp(new THREE.Color(0xfff6e6), 0.7),
      // each tendril's curve, through four points in its body's own space; and where its last two are making for
      ctl: roots.slice(0, n).map((r) => [r.at.clone(), r.at.clone(), r.at.clone(), r.at.clone()]),
      aim: roots.slice(0, n).map((r) => [r.at.clone(), r.at.clone()]),
      /** which thread each tendril is half of */
      thread: roots.slice(0, n).map((_, i) => i),
    };
  };
  const A = half(a, ra, colours[0], boneMats[0]), B = half(b, rb, colours[1], boneMats[1]);
  // each thread: its own time to set out, its own way of feeling about, its own knots
  const threads = Array.from({ length: n }, () => ({ late: rand(), phase: rand() * 6.283, knot: rand() * 6.283 }));
  /** the tendril of B that each thread ends in */
  const partner = Array.from({ length: n }, (_, i) => i);

  const P = new THREE.Vector3(), Q = new THREE.Vector3(), M = new THREE.Vector3(), D = new THREE.Vector3(), mid = new THREE.Vector3(), way = new THREE.Vector3(), rad = new THREE.Vector3();
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), Bn = new THREE.Vector3(), C = new THREE.Vector3(), W = new THREE.Vector3();
  const frame = () => {
    a.group.updateMatrixWorld(); b.group.updateMatrixWorld();
    a.group.localToWorld(P.copy(a.mark)); b.group.localToWorld(Q.copy(b.mark));
    mid.copy(P).lerp(Q, 0.5);
    way.copy(Q).sub(P).normalize();
  };
  const bez = (c: THREE.Vector3[], t: number, out: THREE.Vector3) => { const m = 1 - t; return out.set(0, 0, 0).addScaledVector(c[0], m * m * m).addScaledVector(c[1], 3 * m * m * t).addScaledVector(c[2], 3 * m * t * t).addScaledVector(c[3], t * t * t); };
  const tan = (c: THREE.Vector3[], t: number, out: THREE.Vector3) => { const m = 1 - t; return out.set(0, 0, 0).addScaledVector(c[0], -3 * m * m).addScaledVector(c[1], 3 * m * m - 6 * m * t).addScaledVector(c[2], 6 * m * t - 3 * t * t).addScaledVector(c[3], 3 * t * t).normalize(); };

  /** how far one thread has got, when the whole is at x: they do not all set out together */
  const part = (x: number, late: number) => ease(x * (1 + STAGGER) - STAGGER * late);

  type Half = typeof A;
  /** draw one tube of one half, from its root as far as `far` along its curve */
  const draw = (h: Half, i: number, bone: boolean, far: number, gelFar: number, boneFar: number, secs: number, calm: boolean) => {
    const th = threads[h.thread[i]], c = h.ctl[i], buf = bone ? h.bone : h.gel, at = i * RINGS * SIDES;
    const feel = calm ? 0 : 0.085 * Math.pow(1 - gelFar, 0.8);
    for (let r = 0; r < RINGS; r++) {
      const f = r / (RINGS - 1), t = f * far;
      bez(c, t, C); tan(c, t, T);
      if (r === 0) Nn.set(0.31, 0.74, -0.6).cross(T).normalize(); else Nn.addScaledVector(T, -Nn.dot(T)).normalize();
      Bn.crossVectors(T, Nn);
      // beyond its bone, a tendril feels about for the other; the nearer it comes the less it wanders
      const loose = feel * ease((t - boneFar) / 0.3);
      if (loose > 0) C.addScaledVector(Nn, loose * Math.sin(secs * 1.7 + th.phase + t * 5)).addScaledVector(Bn, loose * Math.cos(secs * 1.25 + th.phase * 2 + t * 4));
      let rr: number;
      if (bone) {
        // it buttresses onto the rib it leaves, is knotted along its length, and closes on its other half in a knuckle
        const whole = BONE * (1 + 0.8 * Math.exp(-t / 0.1)) * (0.9 + 0.16 * Math.sin(t * 23 + th.knot) * Math.sin(t * 9 + th.knot * 2)) * (1 - 0.14 * Math.sin(Math.PI * t));
        const met = ease((far - 0.92) / 0.08);
        rr = (whole * ease((1 - f) / 0.22) + GEL * 0.9 * (1 - ease((1 - f) / 0.22))) * (1 - met) + whole * (1 + 0.5 * bump(1 - t, 0.09)) * met;
        rr *= ease(far / 0.05);
        buf.more[at / 3 + r * SIDES] = 0; // (set below, with the rest of the ring)
      } else {
        // gel: thickest at its root, a bulb at its searching tip, and beads of it going out along it
        const met = ease((far - 0.9) / 0.1), bead = calm ? 0 : Math.pow(Math.max(0, Math.sin(t * 8 - secs * 2.6 + th.phase)), 6);
        rr = GEL * (1.2 - 0.45 * t) * (1 + 0.2 * bead) + GEL * 0.7 * bump(1 - f, 0.13);
        if (r === RINGS - 1) rr *= met;
        // (none of it shows where the bone has closed over it, or before it has set out)
        rr *= ease((far - boneFar) / 0.03) * ease(far / 0.05);
      }
      for (let s = 0; s < SIDES; s++) {
        const ang = (s / SIDES) * 6.2832, cs = Math.cos(ang), sn = Math.sin(ang), o = at + (r * SIDES + s), o3 = o * 3;
        const nx = Nn.x * cs + Bn.x * sn, ny = Nn.y * cs + Bn.y * sn, nz = Nn.z * cs + Bn.z * sn;
        buf.pos[o3] = C.x + nx * rr; buf.pos[o3 + 1] = C.y + ny * rr; buf.pos[o3 + 2] = C.z + nz * rr;
        buf.nor[o3] = nx; buf.nor[o3 + 1] = ny; buf.nor[o3 + 2] = nz;
        if (bone) buf.more[o] = 0.5 + 0.5 * ease(t / 0.16);
        else {
          // paler toward its tip, and bright just ahead of where it is hardening
          const p = clamp(f * f * f * 0.8 + (boneFar > 0.02 && boneFar < 0.98 ? bump(t - boneFar, 0.07) : 0));
          buf.more[o3] = h.base.r + (h.pale.r - h.base.r) * p; buf.more[o3 + 1] = h.base.g + (h.pale.g - h.base.g) * p; buf.more[o3 + 2] = h.base.b + (h.pale.b - h.base.b) * p;
        }
      }
    }
  };

  let drawn = '';
  const self: Bridge = {
    reach: 0, hard: 0, live: false,
    pair() {
      frame();
      // where each root stands about the line between the bodies
      const about = (h: Half) => {
        const u = new THREE.Vector3(Math.abs(way.y) > 0.9 ? 1 : 0, Math.abs(way.y) > 0.9 ? 0 : 1, 0);
        u.addScaledVector(way, -u.dot(way)).normalize();
        const v = new THREE.Vector3().crossVectors(way, u);
        return h.roots.map((r, i) => { h.body.group.localToWorld(W.copy(r.at)).sub(mid); return { i, at: Math.atan2(W.dot(v), W.dot(u)) }; }).sort((p, q) => p.at - q.at);
      };
      const sa = about(A), sb = about(B);
      const gap = (p: number, q: number) => { const d = Math.abs(p - q) % 6.2832; return d > 3.1416 ? 6.2832 - d : d; };
      let turn = 0, least = Infinity;
      for (let s = 0; s < n; s++) { let cost = 0; for (let i = 0; i < n; i++) cost += gap(sa[i].at, sb[(i + s) % n].at); if (cost < least) { least = cost; turn = s; } }
      // each goes not to the one opposite but a few places round, and its neighbour the other way round: so they cross, as a lattice does
      for (let i = 0; i < n; i++) {
        const j = sb[(i + turn + (i % 2 ? -CROSS : CROSS) + n * 2) % n].i;
        partner[sa[i].i] = j;
        B.thread[j] = sa[i].i;
      }
    },
    set(reach, hard) {
      self.hard = clamp(hard);
      self.reach = Math.max(self.hard, clamp(reach));
    },
    step(dt, secs, calm) {
      const any = self.reach > 0.001;
      for (const h of [A, B]) { h.gel.mesh.visible = any && self.reach > self.hard + 0.001; h.bone.mesh.visible = any && self.hard > 0.001; }
      if (!any) return;
      if (self.live) {
        frame();
        const settle = 1 - Math.exp(-dt / 0.45);
        for (let i = 0; i < n; i++) {
          const j = partner[i];
          a.group.localToWorld(P.copy(A.roots[i].at));
          b.group.localToWorld(Q.copy(B.roots[j].at));
          // they meet half way, and never so near the line between the bodies as to cross what passes along it
          M.copy(P).lerp(Q, 0.5);
          rad.copy(M).sub(mid); rad.addScaledVector(way, -rad.dot(way));
          const r = rad.length();
          if (r < 0.25 && r > 1e-4) M.addScaledVector(rad, 0.25 / r - 1);
          D.copy(Q).sub(P);
          const len = D.length() / 2;
          D.normalize();
          // each leaves its rib standing straight out of it, and comes to the other along the line between their roots
          W.copy(A.roots[i].out).transformDirection(a.group.matrixWorld).lerp(way, 0.45).normalize();
          A.aim[i][0].copy(a.group.worldToLocal(C.copy(M).addScaledVector(D, -len * 0.55)));
          A.aim[i][1].copy(a.group.worldToLocal(C.copy(M)));
          A.ctl[i][1].copy(a.group.worldToLocal(C.copy(P).addScaledVector(W, len * 0.5)));
          W.copy(B.roots[j].out).transformDirection(b.group.matrixWorld).lerp(D.clone().negate().lerp(way.clone().negate(), 0.5), 0.45).normalize();
          B.aim[j][0].copy(b.group.worldToLocal(C.copy(M).addScaledVector(D, len * 0.55)));
          B.aim[j][1].copy(b.group.worldToLocal(C.copy(M)));
          B.ctl[j][1].copy(b.group.worldToLocal(C.copy(Q).addScaledVector(W, len * 0.5)));
          A.ctl[i][2].lerp(A.aim[i][0], settle); A.ctl[i][3].lerp(A.aim[i][1], settle);
          B.ctl[j][2].lerp(B.aim[j][0], settle); B.ctl[j][3].lerp(B.aim[j][1], settle);
        }
      }
      // (let go and at rest, nothing about it changes, and it is not drawn again)
      const now = `${self.reach.toFixed(4)} ${self.hard.toFixed(4)}`;
      if (!self.live && now === drawn && self.reach <= self.hard + 0.001) return;
      drawn = now;
      for (const h of [A, B]) {
        for (let i = 0; i < n; i++) {
          const late = threads[h.thread[i]].late, hard = part(self.hard, late), reach = Math.max(hard, part(self.reach, late));
          draw(h, i, false, reach, reach, hard, secs, calm);
          draw(h, i, true, hard, reach, hard, secs, calm);
        }
        for (const t of [h.gel, h.bone]) for (const name of ['position', 'normal', 'color', 'aAO']) { const at = t.mesh.geometry.getAttribute(name); if (at) at.needsUpdate = true; }
      }
    },
    dispose() {
      for (const h of [A, B]) for (const t of [h.gel, h.bone]) { t.mesh.removeFromParent(); t.mesh.geometry.dispose(); }
      for (const m of boneMats) m.dispose();
      gelMat.dispose();
    },
  };
  return self;
}

const mixHex = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/**
 * A bud of two bodies: a new kind of body, not a small copy of either. Its shell is between
 * its parents' in every measure. Its life inside is one parent's kind, in colours turned
 * toward the other's; its bone and its skin are the other parent's; and it carries the
 * small parts of both. Which parent gives which goes turn about, so a second bud is not
 * the first again. `nth` makes each bud its own.
 */
export function budOf(a: Body, b: Body, lookA: Look, lookB: Look, nth: number, gifts: [Element | null, Element | null] = [null, null]): Promise<Body> {
  const flip = nth % 2 === 0;
  const [one, two] = flip ? [b, a] : [a, b], [L1, L2] = flip ? [lookB, lookA] : [lookA, lookB], gift = gifts[flip ? 0 : 1];
  const kind: Inner = one.kind === 'none' ? 'chambers' : one.kind;
  const A = a.recipe, B = b.recipe, mid = (x: number, y: number) => (x + y) / 2;
  // (a mantle and a core each need the second wall they are held in, and a mantle its open end)
  const walled = kind === 'mantle' || kind === 'core';
  const recipe: Recipe = {
    seed: A.seed * 7 + B.seed * 3 + nth * 17,
    cells: Math.round(mid(A.cells, B.cells) * 0.42), grade: mid(A.grade, B.grade), rib: mid(A.rib, B.rib) * 1.5, flat: mid(A.flat, B.flat), web: mid(A.web, B.web),
    inner: walled ? one.recipe.inner : 0, ports: kind === 'chambers' ? 1 : 0, spikes: mid(A.spikes, B.spikes), reach: mid(A.reach, B.reach),
    form: {
      stretch: [mid(A.form.stretch[0], B.form.stretch[0]), mid(A.form.stretch[1], B.form.stretch[1]), mid(A.form.stretch[2], B.form.stretch[2])],
      lobes: kind === 'strands' ? Math.max(2, Math.round(mid(A.form.lobes, B.form.lobes))) : Math.round(mid(A.form.lobes, B.form.lobes)), fold: mid(A.form.fold, B.form.fold) * 0.8, bump: mid(A.form.bump, B.form.bump),
      taper: 0, twist: mid(A.form.twist, B.form.twist), bend: mid(A.form.bend, B.form.bend), open: kind === 'mantle' ? one.recipe.form.open : 0,
    },
    res: 150,
  };
  const other = L2.tints?.[0] ?? L2.gel ?? L2.core ?? '#b9d2da';
  const own = kind === 'chambers' ? L1.tints ?? ['#c8553a', '#d9963a', '#7c3f72', '#b44a63'] : L1.tints;
  const look: Look = {
    tints: own?.map((t, i) => mixHex(t, other, i % 2 ? 0.55 : 0.3)),
    core: L1.core ? mixHex(L1.core, other, 0.35) : undefined, gel: L1.gel, seam: L1.seam,
    // its bone and its skin are the other parent's
    bone: L2.bone, boneTint: L2.boneTint, skin: L2.skin ?? OWN_SKIN[two.kind] ?? undefined, marks: L2.marks,
    elements: [
      // the small things of the parent whose life it has, fewer and larger, as on anything young
      ...(L1.elements ?? []).filter((e) => e.on !== 'shell' && e.on !== 'air' && e.kind !== 'vines').map((e) => ({ ...e, count: Math.ceil(e.count * 0.3), size: e.size * 1.4, by: undefined })),
      // and on its bone, the part the other parent leaves on whatever it gives to
      ...(gift ? [{ ...gift, on: 'shell' as const, count: Math.ceil(gift.count * 0.7), size: gift.size * 1.5, by: undefined }] : []),
    ],
  };
  if (kind === 'chambers' && look.elements!.length === 0) look.elements = [{ kind: 'nuclei', on: 'creases', colour: '#f0b45a', count: 40, size: 0.05 }];
  return growBody(recipe, kind, look);
}
